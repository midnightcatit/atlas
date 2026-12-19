---
title: Design a photo feed
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Nathan Bronson et al., "TAO: Facebook's Distributed Data Store for the Social Graph", USENIX ATC, 2013
  - Instagram Engineering, "What Powers Instagram: Hundreds of Instances, Dozens of Technologies", 2011
  - Amazon, "Amazon S3", AWS Documentation, 2024
---

A photo feed lets people upload photos and serves a fresh, ranked feed to a huge read-heavy audience. It is a news feed with one addition that changes the whole cost: each item is a large binary, so photos live in an [[object store]] and a [[CDN]], never in the feed database. The feed holds references, and the bytes are delivered from the edge.

:::hurry[In a hurry]
A photo feed lets people upload photos and serves a fresh, ranked feed to a huge read-heavy audience. It is a news feed with one addition that changes the whole cost: each item is a large binary, so photos live in an [[object store]] and a [[CDN]], never in the feed database, and the feed holds only references. The bytes and the feed are separate systems with separate scaling. Photos go to [[object storage]] behind a CDN, so a popular photo is served from the edge and the origin is hit once, and resized derivatives are produced asynchronously so upload stays fast. The feed is a [[fan-out]] problem like any other: push to active followers, pull for the largest accounts. The failure that bites is a viral photo: without the CDN, every view hits the origin and the object store, so the edge cache and a long time to live are what keep one photo from taking down the site. Deletes are handled by reference: the feed holds ids, and a deleted post is skipped on read.
:::

:::plain[In plain terms]
People post photos, and their followers see them in a scrolling feed. The photos themselves are big, so they sit in cheap storage and are served from servers near the reader. The feed is a small list of photo ids, ranked, that the app turns into pictures by fetching them from the edge.
:::

## Requirements

- A user uploads a photo; followers see it in a ranked feed.
- The feed opens fast for a reader who follows many accounts.
- Photos load fast worldwide, without hitting one origin.
- Scale to a very uneven follower graph.
- Deletes and edits remove a photo from feeds.

Below the line: filters, captions, likes, and comments. Writes are far rarer than reads, and a photo read is a CDN hit, so the design optimizes the feed assembly and the edge delivery, not the upload.

## Core entities

- **Photo:** the original bytes, plus a set of resized derivatives, in an [[object storage]].
- **Post:** the feed item, a caption plus a photo reference and an author.
- **Feed:** a per-user ranked list of post ids, materialized on [[fan-out]].
- **Follow:** the graph edge that decides who sees a post.

## API

```http
POST /v1/photos
<multipart bytes>

GET /v1/feed?limit=20&cursor=...
```

```json
{ "items": [ { "post_id": "p_9", "photo_url": "https://cdn.../p_9.jpg", "author": "u_2" } ] }
```

The upload returns a post with a CDN url per size. The feed returns references, and the client loads the images straight from the CDN.

## High-level design

1. The client uploads a photo to the upload service.
2. The service stores the original in an [[object storage]] and enqueues a resize job.
3. A worker produces resized derivatives and writes them back to the object store.
4. The post is written and fanned out to follower feeds, holding only the photo id.
5. A feed read returns references, and the CDN serves the bytes near the reader.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Picture a person with a huge following posting a picture. If everyone who looked had to fetch the picture from the one place it is stored, that one place would melt the moment the picture got popular. So the picture is stored in a cheap warehouse and copied out to little depots near every reader, and people fetch it from the nearest depot. The feed, meanwhile, is just a short list of which pictures to show. That split is the whole design: big files in one kind of storage, the list in another.

The first idea is keeping the bytes away from the feed. A feed that stored the actual pictures would be enormous and slow. Instead it stores only the picture's id, and the app turns that id into a picture by asking the nearest depot. That is what lets the feed open fast no matter how many accounts the reader follows.

The second idea is preparing the picture once. When someone uploads, the system stores the original and sends a job to make smaller copies for different screen sizes. That work happens in the background, so the upload feels quick and nobody waits for it.

The third idea is what makes or breaks it: the popular picture. Without the depots, every single view would hit the one warehouse, and one hit picture could take the whole site down. So the depots keep a copy with a long shelf life, and almost all the traffic is served far from the warehouse.

The one idea: keep the big bytes in bulk storage behind edge copies, keep the feed as a short list of ids, and let the edge absorb the popularity.
:::

The bytes and the feed are separate systems with separate scaling. Photos go to an [[object storage]] behind a [[cdn]], so a popular photo is served from the edge and the origin is hit once, and the derivatives are produced asynchronously so upload stays fast. The feed is a fan-out problem like any other: push to active followers, pull for the largest accounts. The failure that bites is a viral photo: without the CDN, every view hits the origin and the object store, so the edge cache and a long ttl are what keep one photo from taking down the site. Deletes are handled by reference: the feed holds ids, and a deleted post is skipped on read.

## Check yourself

:::check[Why do the photo bytes and the feed scale as separate systems?]
Photos go to object storage behind a CDN, so a popular photo is served from the edge and the origin is hit once, while derivatives are produced asynchronously. The feed is a fan-out problem with a pull path for the largest accounts.
:::
