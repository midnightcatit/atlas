---
title: Design an object store
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Amazon, "Amazon S3", AWS Documentation, 2024
  - Doug Beaver et al., "Finding a Needle in Haystack: Facebook's Photo Storage", OSDI, 2010
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Cloudflare, "R2 Storage", 2024
---

An [[object store]] keeps immutable blobs under a key, durable and cheap, with no database in the path. Files, images, and video are far too large and too numerous for a relational store, and they are written once and read many times, so the design is a flat namespace of keys mapped to chunks spread across many disks.

:::hurry[In a hurry]
An object store keeps immutable blobs under a key, durable and cheap, with no database in the path. Files, images, and video are too large and too numerous for a relational store, so the design is a flat namespace of keys mapped to chunks spread across many disks. The design separates the bytes from the metadata. The bytes are chunks on many disks, replicated or erasure-coded so a disk loss is survivable, and the metadata is a small, strongly consistent map that can itself be a [[key-value store]]. Immutability is the simplifying choice: an object's chunks never change, so a write is a new set of chunks and one metadata swap, and a reader sees either the old object or the new one. A PUT is idempotent by key, so the same bytes again leave one object, while a different body replaces it, and a GET streams the bytes with an [[ETag]] a client can cache against. The failure that bites is a partial upload that leaves orphaned chunks and no record, so uploads stage durably and commit on the metadata write, and a collector reclaims unreferenced chunks only after a grace period longer than any in-flight read.
:::

:::plain[In plain terms]
An object store is a place to put files and get them back by name. The files are big and there are billions of them, so no single machine holds them. The store chops each file into pieces, spreads the pieces across many disks, and keeps a small map of which pieces make up which file. A file never changes once written.
:::

## Requirements

- `put(key, bytes)` and `get(key)` for objects from bytes to terabytes.
- Durability across disk and machine loss, with no data loss.
- Scale to billions of objects and exabytes of bytes.
- Cheap storage and cheap reads; no per-object server to run.
- Immutable objects: a write replaces, never edits in place.

Below the line: versioning, lifecycle rules, and [[multi-region]] replication. There is no rename and no partial update; those are the application's job. Consistency is strong for a new key and eventual for overwrites in some designs.

## Core entities

- **Object:** the immutable bytes under a key, plus its metadata.
- **Key:** the flat name, which may contain slashes but has no real hierarchy.
- **Chunk:** a fixed-size piece of an object, the unit placed on a disk.
- **Placement:** the map from a chunk to the disks that hold it, replicated for durability.
- **Metadata:** size, checksum, content type, and the placement, kept apart from the bytes.

## API

```http
PUT /{bucket}/{key}
<bytes>

GET /{bucket}/{key}
```

```http
HTTP/1.1 200 OK
ETag: "9b2cf0..."
Content-Length: 10485760
```

The `PUT` is idempotent by key: sending the same bytes again leaves the same one object under that key, while a different body replaces it. The `GET` streams bytes and an [[ETag]], which a client uses to cache and to check for a change.

## High-level design

1. The client uploads an object to the gateway.
2. The store splits it into chunks and computes a checksum per chunk.
3. Each chunk is placed on several disks across failure domains, and the placement is recorded.
4. The metadata service writes the object record, key to chunk list, once all chunks are durable.
5. A `GET` looks up the metadata, then streams the chunks from their disks.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Picture a library where books can only be shelved, never scribbled in, and a single librarian keeps a card for each book saying which shelves hold its pages. You bring a book, the library copies its pages onto several shelves so a fire on one shelf cannot destroy it, and only then does the librarian write the card. To read a book you show its title, the librarian reads the card, and the pages are gathered from their shelves. That is an object store.

The first idea is that the pages and the card are kept apart. The pages are big and many, so they are spread over countless shelves and copied for safety. The card is small, and there is exactly one current card per title, kept in a tidy index. Splitting them is what lets the collection grow to billions of books: the heavy part is spread wide, and the small part stays easy to look up.

The second idea is that a book never changes once shelved. There are no edits and no renames inside it. To replace a book you shelve a fresh set of pages and swap its card, so a reader sees either the whole old book or the whole new one, never a half-written mess. That is what makes reads simple.

The third idea is what happens when an upload is interrupted. If pages are shelved but the card is never written, the book does not exist and nobody can find its pages. So the write is not done until the card is written, and a clean-up pass waits a good while before reclaiming any leftover pages, in case a slow reader is still using them. The one idea: keep the small index and the big bytes apart, never edit in place, and make a write finish only when the index says so.
:::

The design separates the bytes from the metadata. The bytes are chunks on many disks, replicated or erasure-coded so a disk loss is survivable, and the metadata is a small, strongly consistent map that can be its own [[key-value store]]. Immutability is the simplifying choice: an object's chunks never change, so a write is a new set of chunks and one metadata swap, and a reader either sees the old object or the new one. The failure that bites is a partial upload that leaves orphaned chunks and no metadata record, so uploads stage durably and commit by the metadata write, and a collector reclaims unreferenced chunks only after a grace period longer than any in-flight read.

## Check yourself

:::check[Why does an upload stage durably and commit with a metadata write?]
A partial upload would otherwise leave orphaned chunks with no metadata record. Committing by the metadata write makes the object appear atomically, and a collector reclaims unreferenced chunks only after a grace period longer than any in-flight read.
:::
