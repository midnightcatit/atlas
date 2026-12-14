"""A durable key-value store on an append-only log.

Guide: /build/key-value-store
    Step 1 fixes the interface: put, get, delete, close.
    Step 2 chooses an append-only log, with a small record header.
    Step 3 encodes and decodes a record (working here).
    Step 4 keeps an in-memory index of key to (offset, length).
    Step 6 recovers by replaying the log (working here).

Still to build:
    Step 5: durability. Group commit, and decide which writes must be durable
            before you answer.
    Step 7: compaction. Rewrite the latest record for each live key.
    Step 8: a sorted index for range scans, and a Bloom filter for misses.
    Step 9: one writer, many readers, with a lock around the append.
"""

from __future__ import annotations

import os
import struct
import zlib
from typing import Optional

# Step 3: big-endian header: crc32, tombstone, key_len, val_len.
HEADER = struct.Struct(">I B I I")


def encode(key: bytes, value: Optional[bytes]) -> bytes:
    """Encode one record. A None value is a tombstone (a delete)."""
    tombstone = 1 if value is None else 0
    payload = key + (b"" if value is None else value)
    crc = zlib.crc32(payload) & 0xFFFFFFFF
    return HEADER.pack(crc, tombstone, len(key), 0 if value is None else len(value)) + payload


def decode(buf: bytes):
    """Decode one record, or return None if it is short or corrupt.

    The None return is how the recovery loop knows to stop (Step 6).
    """
    if len(buf) < HEADER.size:
        return None
    crc, tombstone, klen, vlen = HEADER.unpack(buf[: HEADER.size])
    body = buf[HEADER.size : HEADER.size + klen + vlen]
    if len(body) < klen + vlen:
        return None
    if (zlib.crc32(body) & 0xFFFFFFFF) != crc:
        return None
    key = body[:klen]
    value = None if tombstone else body[klen:]
    return key, value, HEADER.size + klen + vlen


class LogStore:
    """A log-structured key-value store. One writer at a time.

    Keys and values are bytes, so the engine never worries about encoding.
    A missing key returns None, which is different from an empty value.
    """

    def __init__(self, path: str):
        self.path = path
        self.index: dict[bytes, tuple[int, int]] = {}
        self.fp = open(path, "ab+")
        self._recover()

    # Step 1: the interface.
    def put(self, key: bytes, value: bytes) -> None:
        self._append(key, value)

    def get(self, key: bytes) -> Optional[bytes]:
        loc = self.index.get(key)
        if loc is None:
            return None
        off, length = loc
        self.fp.seek(off)
        record = decode(self.fp.read(length))
        return None if record is None else record[1]

    def delete(self, key: bytes) -> None:
        self._append(key, None)

    def close(self) -> None:
        self.commit()
        self.fp.close()

    # Step 4: append a record and update the index.
    def _append(self, key: bytes, value: Optional[bytes]) -> None:
        self.fp.seek(0, 2)  # end of file
        off = self.fp.tell()
        blob = encode(key, value)
        self.fp.write(blob)
        if value is None:
            self.index.pop(key, None)
        else:
            self.index[key] = (off, len(blob))

    # Step 5: make a write durable. TODO: group commit, and decide which
    # writes must be durable before you answer and which may sit in the buffer.
    def commit(self) -> None:
        self.fp.flush()
        os.fsync(self.fp.fileno())

    # Step 6: replay the log from the start and rebuild the index. Stop at the
    # first record that will not decode, and drop the torn tail.
    def _recover(self) -> None:
        self.fp.seek(0)
        good_end = 0
        while True:
            off = self.fp.tell()
            head = self.fp.read(HEADER.size)
            if len(head) < HEADER.size:
                break
            _, tombstone, klen, vlen = HEADER.unpack(head)
            body = self.fp.read(klen + vlen)
            record = decode(head + body)
            if record is None:
                break  # torn or corrupt: keep everything before it
            key, value, total = record
            if value is None:
                self.index.pop(key, None)
            else:
                self.index[key] = (off, HEADER.size + klen + vlen)
            good_end = off + total
        if good_end != self.fp.seek(0, 2):
            self.fp.truncate(good_end)
            self.fp.flush()

    # Step 7: compaction. Write the latest record for each live key to a new
    # file, fsync it, and os.replace it over the log. TODO: implement compact.
    # fsync the directory too, so the rename itself survives a crash.

    # Step 8: a sorted index for range scans, and a Bloom filter for misses.
    # TODO: range(start, end) once a range scan is needed.

    # Step 9: one writer, many readers. TODO: a lock around _append and the
    # index update; readers take the lock to read the location, then read the
    # file outside it.
