---
title: How a CDN works
last_reviewed: 2026-12-16
references:
  - Cloudflare CDN documentation, developers.cloudflare.com
  - Amazon CloudFront documentation, docs.aws.amazon.com
  - Alex Xu, System Design Interview, 2020
---

A [[CDN]] is a network of cache servers placed around the world. A request for an asset is answered by a server near the user instead of one far away, which cuts latency and takes most of the load off the origin, because most requests never reach it.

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
