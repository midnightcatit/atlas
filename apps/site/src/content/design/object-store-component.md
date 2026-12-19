---
title: How an object store works
last_reviewed: 2026-12-16
references:
  - Amazon S3 documentation, docs.aws.amazon.com
  - Cloudflare R2 documentation, developers.cloudflare.com
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

An [[object store]] keeps blobs of bytes under a key and serves them over plain [[HTTP]]. There is no directory, no in-place edit, and no query: you write a whole object, read a whole object, and delete one. It is the cheapest and most durable place to keep files, images, video, backups, and a data lake.

:::hurry[In a hurry]
An object store keeps blobs of bytes under a key and serves them over HTTP. There is no directory, no in-place edit, and no query: you write a whole object, read a whole object, and delete one. Immutability is the design, so a change is a new key and a version id names each write. Durability comes from copying each object across machines and zones, so a node or a zone loss costs nothing. The parts that bite are cost and the listing. Egress grows with traffic, so big reads are served through a [[CDN]] rather than the origin. A listing can lag behind a write, so a list is never used to decide correctness. And a bucket with no lifecycle rule grows forever, so old objects are expired or moved to a cheaper tier on a schedule. The whole thing scales to almost unlimited size because the key space is flat and no server owns a file; the store is a map from key to immutable bytes, spread across many disks and copied for safety.
:::

:::plain[In plain terms]
An object store is a giant key to bytes map over the network. You save a whole file under a name, load it back by name, and never change it in place, which is what makes it cheap and almost unlimited.
:::

## Requirements

### Above the line

- Store a blob under a key and read it back by key.
- Be durable across machine and zone loss.
- Scale to almost unlimited size.

### Below the line

- Copy each object across zones or regions.
- Serve reads without touching the origin twice.
- Bound cost with lifecycle and egress rules.

## Core entities

- **Bucket:** a named container of objects.
- **Key:** the name an object is stored under.
- **Object:** the immutable bytes plus metadata.
- **Version:** one write of an object, named by an id.
- **Prefix:** a key prefix, used for listing and layout.

## API

The interface is HTTP: put, get, delete, and list. A large object is uploaded in parts.

```text
PUT    /bucket/key          # write a whole object
GET    /bucket/key          # read it back
DELETE /bucket/key          # remove it
GET    /bucket?prefix=logs/ # list by prefix
```

## High-level design

1. The client sends an HTTP PUT with the object bytes.
2. The front end writes the metadata and the bytes.
3. The object is copied across zones for durability.
4. A GET reads the metadata, finds the bytes, and streams them back.
5. A version id names the write, and a delete can remove one version.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a warehouse that rents space by the box, and you never get to open a box once it is sealed. You arrive with a box, label it with a name, hand it over, and that name is how you get it back. You cannot edit what is inside a stored box; to change it you seal a new box under a new name. That is an object store: a place that keeps whole things under a name and gives them back on request.

Why keep them sealed? Because it makes the whole system simple and cheap. If things could be edited in place, the warehouse would need fancy locking and would have to hold each box on one special shelf. Sealed boxes can be copied to several shelves in different buildings, so losing one building costs nothing, and one box can be split across many shelves so no single shelf is full. A small catalogue records which label points to which pieces.

The two catches are money and the catalogue. Getting a box out costs, and popular boxes are handed out from a nearby copy point instead of the far warehouse every time, which is what a content network does. And the catalogue can briefly lag behind a new box, so you never trust the list alone to decide what exists; you ask for the name directly.

The one idea: store each thing whole under a name, never edit it, copy it for safety, and treat the name as the truth rather than the list.
:::

Immutability is the design: an object is never edited in place, so a change is a new key, and a version id names each write. Durability comes from copying each object across machines and zones, so a node or a zone loss costs nothing. The parts that bite are cost and the listing: egress grows with traffic, so serve big reads through a [[CDN]], and a listing can lag behind a write, so never let a list drive correctness. A bucket with no lifecycle rule grows forever, so expire or tier old objects on a schedule.

## Check yourself

:::check[Why is immutability the design of an object store?]
An object is never edited in place, so a change is a new key and a version id names each write. Durability comes from copying across machines and zones, so a loss costs nothing and a reader sees either the old object or the new one.
:::
