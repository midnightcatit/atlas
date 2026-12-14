# key-value-store starter

A runnable skeleton for the key-value store guide. It keeps a dictionary on
disk and gives it back after a crash: `put`, `get`, and `delete`, backed by an
append-only log with a small per-record header and a CRC.

Guide: /build/key-value-store

## What is here

- `logstore.py`: the store. The interface (`put`, `get`, `delete`, `close`),
  record `encode` and `decode`, and log recovery on open.
- `test_logstore.py`: tests for the parts the skeleton already does.

The interface, the record format, and the data model match the guide. Keys and
values are `bytes`, and a missing key returns `None`, which is different from
a key whose value is empty bytes.

## Run it

Needs Python 3.10 or newer. No packages, no install step.

Run the tests:

    python3 -m unittest -v

or, the same tests without the discovery step:

    python3 test_logstore.py

A quick look at the store from a prompt:

    python3 -c "from logstore import LogStore; s = LogStore('demo.log'); s.put(b'hello', b'world'); print(s.get(b'hello')); s.close()"

## What to build first

The skeleton writes records, reads them back, and recovers after a crash. The
durability and the space bounds are left for you. Work in this order:

1. Step 5: durability. Decide which writes must be durable before you answer,
   and add group commit so a batch of writes shares one `fsync`.
2. Step 7: compaction. Rewrite the latest record for each live key to a new
   file, fsync it, `os.replace` it over the log, then fsync the directory.
3. Step 8: a sorted index for range scans, and a Bloom filter for the misses,
   once the miss rate starts to hurt.
4. Step 9: one writer and many readers, with a lock around the append and the
   index update.

The guide's "What to check" list is the test plan to grow into, including the
torn write and the CRC flip.
