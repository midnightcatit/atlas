---
title: How a CDN works
last_reviewed: 2026-12-16
references:
  - Cloudflare CDN documentation, developers.cloudflare.com
  - Amazon CloudFront documentation, docs.aws.amazon.com
  - Alex Xu, System Design Interview, 2020
---

A [[CDN]] is a network of cache servers placed around the world. A request for an asset is answered by a server near the user instead of one far away, which cuts latency and takes most of the load off the origin, because most requests never reach it.

:::hurry[In a hurry]
A CDN is a network of cache servers placed around the world, so a request for an asset is answered by a server near the user instead of the origin far away. That cuts latency and takes most of the read load off the origin, because a hit never travels the whole way. The design turns on the cache key: include every header the response varies on and a copy for one user never reaches another, include too few and nothing is ever a hit, and the two pull in opposite directions. The hard part is invalidation. A versioned URL makes a deploy a new key, so the old copy simply ages out, while a shared URL needs a purge, which is slow and global. So the advice is a long TTL on a versioned URL and a small key. A miss storm is the other risk: a popular key that expires on thousands of edges at once hits the origin together, so the big CDNs keep a shield cache in front of it.
:::

:::plain[In plain terms]
A CDN keeps copies of your files on servers in many cities, so a visitor downloads from a machine close to them instead of one across the world. Faster for the visitor, and much less work for your own server.
:::

## Requirements

### Above the line

- Answer an asset from a server near the user.
- Cut latency and origin load.
- Cache by a key you control.

### Below the line

- Invalidate or version an asset on change.
- Scale to a global audience.
- Terminate [[TLS]] and absorb attacks at the edge.

## Core entities

- **Edge:** a point of presence near the user.
- **Cache key:** the URL plus the headers you include.
- **TTL:** how long an edge copy is fresh.
- **Origin:** the source the edge fills from.
- **Purge:** removing a cached copy before its TTL.

## API

The interface is the same [[HTTP]] request as before, with cache headers that tell the edge what to do.

```text
GET /app.abc123.js       # versioned URL, cache forever
Cache-Control: public, max-age=31536000, immutable
GET /api/feed            # private, do not cache
Cache-Control: private, no-store
```

## High-level design


:::beginner[Like I'm new]
A CDN is a way to put copies of a website's files close to the people who ask for them. Without it, every request for an image or a script travels to one far-away server, and the further it is, the longer it waits. With it, the same file sits in many places around the world, and a request is answered by the nearest one.

The way it works is caching. The first time an edge asks the main server for a file, it keeps a copy. The next request for the same file is answered from that copy, without troubling the main server at all. Because most requests are for the same handful of popular files, the main server ends up handling a small fraction of the traffic.

Two details decide whether this works or breaks. The first is the cache key, which is what the edge uses to decide whether two requests want the same thing. If the key ignores something the answer depends on, one user's copy can be served to another; if the key includes too much, every request looks different and nothing is ever reused. The second is how to deal with a file that changes. The clean trick is to give a changed file a new name, so it is a new key and needs no cleanup, while a file that keeps its name has to be cleared from every edge at once, which is slow. Think of a chain of shops each keeping a copy of the day's menu: a new dish gets a new name and spreads on its own, while changing a dish under the same name means telling every shop to throw out the old one. The one idea to carry: copies near the reader, a key that is just right, and a new name for a changed file.
:::
1. The user requests an asset from the nearest edge.
2. The edge checks its cache key and serves a fresh hit.
3. On a miss, the edge fetches from the origin and fills the copy.
4. A versioned URL makes the next deploy a new key, so no purge is needed.
5. A shared URL that must change early is purged, which is slow and global.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The cache key is the design. Include every header the response varies on, or a copy for one user is served to another; include as few as you can, or nothing is ever a hit. Prefer a versioned URL, app.abc123.js, so a deploy is a new key and no purge is ever needed, over a shared URL that needs a slow global purge. Set a long TTL on the versioned assets and a short or no TTL on private ones. The edge is also a place to terminate TLS, cache an API response, and absorb a volumetric attack before it reaches the origin.

## Check yourself

:::check[Why does the cache key decide a CDN's design?]
Every header the response varies on must be in the key, or one user's copy is served to another, and too many parts in the key means nothing ever hits. A versioned URL makes a deploy a new key, so no purge is needed.
:::
