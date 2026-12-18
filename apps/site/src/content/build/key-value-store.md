---
title: Build a key-value store
last_reviewed: 2026-12-01
references:
  - O'Neil, Cheng, Gawlick and O'Neil, "The Log-Structured Merge-Tree (LSM-Tree)", Acta Informatica 33(4), 1996
  - Sheehy and Smith, "Bitcask: A Log-Structured Hash Table for Fast Key/Value Data", Basho, 2010
  - Rosenblum and Ousterhout, "The Design and Implementation of a Log-Structured File System", ACM TOCS, 1992
  - Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

You will build a store that keeps a dictionary on disk and gives it back after a crash. It supports `put`, `get`, and `delete`, it survives a restart, and it does not grow without bound. This is the engine under a database: the part that decides what a write costs and what happens when the power goes out mid-write.

It is worth building because durability is where the abstractions end. Every database you have used is making a promise about your data, and that promise is implemented by code that writes bytes to a file and calls `fsync` at the right moment. Write it once and you will never again wonder why a database is slow on the commit.

:::plain[In plain terms]
Keep the dictionary in memory so reads are instant, and write every change to a file on disk before you answer. If the process dies, you rebuild the dictionary by reading the file back from the start. The two hard parts are writing to the file cheaply, and stopping the file from growing forever as you overwrite the same keys.
:::

## Step 1: Fix the interface

Keep the surface tiny and pure, so the storage engine is easy to reason about.

```python
from typing import Protocol, Optional

class Store(Protocol):
    def put(self, key: bytes, value: bytes) -> None: ...
    def get(self, key: bytes) -> Optional[bytes]: ...
    def delete(self, key: bytes) -> None: ...
    def close(self) -> None: ...
```

Keys and values are `bytes`, not strings, so the engine never worries about encoding. A missing key returns `None`, which is different from a key whose value is empty. Keep that distinction all the way through.

## Step 2: Choose the on-disk format

The simplest durable design is an append-only log, the same idea as a [[write-ahead log]]. You never modify a record in place. You append the new value to the end of the file and remember where it is. Overwriting a key writes a new record and leaves the old one as garbage until compaction removes it.

:::figure[io-path]

Append-only matters because of the disk. Writing to the end of a file is a sequential write, and sequential writes are fast on every kind of storage. Rewriting a record in the middle is a random write, which on a spinning disk costs a seek and on a [[solid-state drive]] costs a whole erase block. The log-structured file system paper made this argument for files, and Bitcask made it for a [[key-value store]]: keep the writes sequential and put the random access in memory instead.

Each record on disk has a small header, then the key, then the value:

```text
+--------+--------+--------+--------+--------+--------+--------+--------+
|  crc32 (4 bytes)  | tombstone (1)  |  key_len (4)   |  val_len (4)   |
+--------+--------+--------+--------+--------+--------+--------+--------+
|  key bytes ...                                  |  value bytes ...   |
+--------------------------------------------------+-------------------+
```

The [[CRC]] covers the header and the payload, so a torn or corrupted record is detectable. The tombstone byte marks a deletion, so a `delete` is just a record with no value.

## Step 3: Encode and decode a record

Pack the fixed header with `struct`, then append the variable-length parts.

```python
import struct, zlib

HEADER = struct.Struct('>I B I I')  # crc, tombstone, key_len, val_len

def encode(key: bytes, value: bytes | None) -> bytes:
    tombstone = 1 if value is None else 0
    payload = key + (b'' if value is None else value)
    crc = zlib.crc32(payload) & 0xFFFFFFFF
    return HEADER.pack(crc, tombstone, len(key), 0 if value is None else len(value)) + payload

def decode(buf: bytes):
    if len(buf) < HEADER.size:
        return None
    crc, tombstone, klen, vlen = HEADER.unpack(buf[:HEADER.size])
    body = buf[HEADER.size:HEADER.size + klen + vlen]
    if len(body) < klen + vlen or (zlib.crc32(body) & 0xFFFFFFFF) != crc:
        return None
    key = body[:klen]
    value = None if tombstone else body[klen:]
    return key, value, HEADER.size + klen + vlen
```

Use big-endian (`>`) explicitly. A file format that depends on the machine's byte order will surprise you the day you move it. The `decode` function returns `None` for anything short or corrupt, and that is how the recovery loop knows to stop.

## Step 4: Keep an in-memory index

The index maps each live key to where its latest record starts and how long it is. A plain `dict` is enough.

```python
class LogStore:
    def __init__(self, path: str):
        self.path = path
        self.index: dict[bytes, tuple[int, int]] = {}
        self.fp = open(path, 'ab+')
        self._recover()

    def put(self, key: bytes, value: bytes) -> None:
        self._append(key, value)

    def get(self, key: bytes) -> bytes | None:
        loc = self.index.get(key)
        if loc is None:
            return None
        off, length = loc
        self.fp.seek(off)
        rec = decode(self.fp.read(length))
        return None if rec is None else rec[1]

    def _append(self, key: bytes, value: bytes | None) -> None:
        self.fp.seek(0, 2)                 # end of file
        off = self.fp.tell()
        blob = encode(key, value)
        self.fp.write(blob)
        if value is None:
            self.index.pop(key, None)
        else:
            self.index[key] = (off, len(blob))
```

The offset is the file position before the write, and the length is the whole encoded record, so `get` reads exactly one record. A `delete` appends a tombstone and removes the key from the index, which makes the delete invisible to readers immediately while still being durable.

## Step 5: Make it durable

A `write` call puts bytes in the operating system's [[page cache]], not on the platter. If the machine loses power before the kernel flushes, the bytes are gone. `flush` pushes the Python buffer into the kernel, and `os.fsync` asks the kernel to push it to the device and not return until the device has it.

```python
import os

def commit(self) -> None:
    self.fp.flush()
    os.fsync(self.fp.fileno())
```

:::figure[io-latency]

`fsync` is the expensive call, and it is where a database earns its latency. On a spinning disk it waits for a rotation; on flash it waits for the controller to write and confirm. The usual fix is group commit: let several writes queue, then flush and `fsync` once for the whole group. That trades a little latency on each write for far more throughput, and it is the reason a database can be fast and durable at the same time. Decide explicitly which writes must be durable before you answer and which may sit in the buffer.

## Step 6: Recover from the log

On open, replay the log from the start and rebuild the index. Stop at the first record that will not decode, because everything after a torn write is suspect.

```python
def _recover(self) -> None:
    self.fp.seek(0)
    while True:
        off = self.fp.tell()
        head = self.fp.read(HEADER.size)
        if len(head) < HEADER.size:
            break
        _, tombstone, klen, vlen = HEADER.unpack(head)
        body = self.fp.read(klen + vlen)
        rec = decode(head + body)
        if rec is None:
            break                          # torn or corrupt: stop here
        key, value, total = rec
        if value is None:
            self.index.pop(key, None)
        else:
            self.index[key] = (off, HEADER.size + klen + vlen)
    self.fp.truncate()                     # drop the partial tail
```

Truncating the partial tail is a small repair: the bytes after the last good record were never acknowledged, so removing them keeps the log appendable. A crash during a write leaves a short or bad record, and the CRC catches it.

## Step 7: Compact the log

The log only grows. Compaction rewrites it keeping only the latest record for each live key. Write the survivors to a new file, then swap it into place.

```python
def compact(self, tmp_path: str) -> None:
    out = open(tmp_path, 'wb')
    for key in list(self.index):
        value = self.get(key)
        if value is not None:
            out.write(encode(key, value))
    out.flush(); os.fsync(out.fileno()); out.close()
    self.fp.close()
    os.replace(tmp_path, self.path)        # atomic rename
    d = os.open(os.path.dirname(self.path) or '.', os.O_DIRECTORY)
    os.fsync(d)                            # make the rename durable too
    self.fp = open(self.path, 'ab+')
    self._recover()
```

The rename is atomic, so a crash either leaves the old file or the new one, never a half-written mix. Fsync the directory as well, or the rename itself may not have reached the disk. This is the same shape as a [[log-structured merge]] tree: you keep writes sequential and pay for it later with a merge. The LSM-tree paper generalizes this from one file to a set of sorted runs with levels, and it is the design behind RocksDB and Cassandra.

## Step 8: A sorted index for ranges, and a Bloom filter for misses

A `dict` cannot answer "give me every key between `b` and `d`", because it has no order. Keep the keys in a sorted structure and a range scan walks it in order, which is what turns a key-value store into something a database can build an index on. The other read cost is the miss: a lookup for a key that does not exist still costs a disk read. A [[Bloom filter]], a small bitmap that says "definitely not here" or "maybe here", lets you skip the definite misses. Add one when the miss rate starts to hurt, not before.

## Step 9: One writer, many readers

The index is shared state. The simplest correct rule is one writer and many readers, with the writer taking a lock only around the append and the index update. Readers take the lock briefly to read the location and then read the file outside it. Do not reach for a cleverer scheme until a profile says the lock is the problem.

## What to check

- Round trip: `put` then `get` returns the value, including a value that is empty bytes.
- Persistence: write, close, reopen, and read the same values back.
- Torn write: append a truncated record by hand, reopen, and assert the store still opens and serves the keys before it.
- Delete: `delete` then `get` returns `None`, and the deletion survives a restart.
- Compaction: after many overwrites of one key, compact, and assert the live value is right and the stale records are gone.
- CRC: flip a byte in a record and assert `decode` rejects it.
- Large values: a value larger than the read buffer round trips.

The failure modes worth trying on purpose:

- A crash between the two halves of compaction. Confirm the old file is still intact.
- Forgetting to fsync the directory after the rename. On some file systems the rename is lost.
- An index that grows with every dead record. Compaction is what bounds it, and nothing else.
- A value that contains bytes that look like a header. Length-prefixing, not scanning for a delimiter, is what keeps that safe.

## Where to go next

Read module 14 for the storage and I/O path, [[DMA]], and why a sequential write and a random write cost different things; and module 43 for how a database layers transactions, indexes, and recovery on top of a store like this one.
