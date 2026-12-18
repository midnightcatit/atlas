---
title: Design a file sync service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Dropbox, "Rewriting the heart of our sync engine", 2020
  - Amazon, "Amazon S3", AWS Documentation, 2024
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Niraj Tolia et al., "Opportunistic Use of Content Addressable Storage", USENIX, 2003
---

A file sync service stores files and keeps many devices in sync without losing edits or clobbering them. The hard part is that the same file changes on two devices at once, offline, and both must be reconciled when they reconnect.

:::plain[In plain terms]
You put a file in a folder and it appears on all your devices. If you edit it on a laptop and a phone at the same time, the service must notice and decide what to keep. It stores files by their content, so identical files take space once, and it keeps versions so an old copy is never lost.
:::

## Requirements

- Upload, download, and delete files from many devices.
- Sync a change to every device within seconds.
- Detect a conflict when one file changes in two places.
- Deduplicate identical content, so storage is not wasted.
- Never lose an edit, even when devices are offline for days.

Below the line: sharing, permissions, and a web UI. A block is [[immutable]] once written; the metadata changes often. Correctness means no silent data loss, so a conflict is surfaced, never resolved by overwriting.

## Core entities

- **File:** a named object with a current version.
- **Block:** a content-addressed chunk, stored once and referenced by hash.
- **Version:** a snapshot of a file's block list at a point in time.
- **Device:** a client with a local cursor into the change history.
- **Change:** a metadata event, such as a new version or a rename.

## API

```http
POST /v1/files/{id}/blocks   <bytes>
PUT  /v1/files/{id}          { "blocks": ["h1","h2"], "parent": "v_9" }
GET  /v1/changes?since=cursor
```

A write uploads any missing blocks, then commits a new version that references them by hash. A device polls `GET /v1/changes` with its cursor to learn what moved.

## High-level design

1. The client splits a file into blocks and hashes each one.
2. It uploads only blocks the server does not already have, checked by hash.
3. It commits a new version that lists the block hashes and names the parent version.
4. The commit is appended to the file's history and published to other devices.
5. Each device applies the change list from its cursor, downloading missing blocks.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Content addressing is the core: a block is stored once under its hash, so a small edit reuses most blocks and uploads only what changed. The version history is a chain, and each commit names its parent, so the server can tell whether a new commit is a fast-forward or a conflict. A conflict, two children of one version, is surfaced as a copy rather than resolved by overwriting, because silently dropping an edit is the one unacceptable outcome. The failure that bites is the offline device: it reconnects with a stale parent, so the commit is checked against the current head and a divergent branch is preserved, never merged blindly.

## Check yourself

:::check[Why is a conflict surfaced as a copy rather than resolved by overwriting?]
Content addressing stores a block once under its hash, and a divergent branch means two edits from one parent. Silently dropping an edit is the one unacceptable outcome, so the branch is checked against the current head and preserved, never merged blindly.
:::
