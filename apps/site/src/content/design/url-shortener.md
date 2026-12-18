---
title: Design a URL shortener
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - IETF, RFC 3986, Uniform Resource Identifier, 2005
  - Alex Xu, System Design Interview, Volume 1, 2020
  - Cloudflare, "What is a URL shortener", Learning Center, 2024
---

A URL shortener maps a long address to a short code and redirects the reader fast. It looks trivial, and one number makes it hard: reads outnumber writes by thousands to one, so the redirect is on the hottest path in the system. The whole design is a key-value lookup that answers in single-digit milliseconds at the edge, where the redirect traffic lands.

:::plain[In plain terms]
You paste a long link, get a short one, and anyone who opens the short one is sent to the long one. Almost all the traffic is the redirect, so the design is a fast lookup from code to url, cached everywhere, with a tiny write path that mints new codes without collisions.
:::

## Requirements

- Given a long url, return a short code that maps back to it.
- Given a code, redirect to the original url with a `301` or `302`.
- The redirect is fast: single-digit milliseconds at the edge.
- Codes are unique and hard to guess, so no one can enumerate all links.
- Links can expire, and a link can be disabled.

Below the line: custom aliases, click analytics, and per-user quotas. Reads dominate so completely that the write path can be slow and central; the read path cannot touch a central store on the hot path.

## Core entities

- **Link:** the mapping `code -> long_url`, with an owner, a creation time, and an expiry.
- **Code:** the short token, base62 of a number or a random string, the key of the lookup.
- **Redirect:** the hot read, a lookup by code returning the target.
- **Counter:** the sequence that mints codes without collisions.

## API

Two calls, one write and one read.

```http
POST /urls
{ "long_url": "https://example.com/a/very/long/path?with=params" }
```

```http
HTTP/1.1 201 Created
{ "code": "aZ3k9", "short_url": "https://s.example/aZ3k9" }
```

```http
GET /{code}
HTTP/1.1 302 Found
Location: https://example.com/a/very/long/path?with=params
```

The write returns the code; the read is the redirect. A `302` is used, not a `301`, and the response carries `Cache-Control: no-store`, so the click reaches the service and can be counted.

## High-level design

1. The client posts a long url to the write service.
2. The service mints a code from a [[id service]] counter or a random token and stores the mapping.
3. It returns the short url.
4. On a redirect, the edge looks the code up in a [[redis]] cache first.
5. A cache miss falls through to the [[key-value store]], and the result is cached with a long time to live.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The code has two jobs: unique and unguessable. A counter minted by an id service gives short codes, but sequential codes are guessable, so the counter is scrambled or the codes are random. The read is served from a cache at the edge, because a redirect that reaches a central store on every click cannot hold the traffic. A long ttl keeps the hit fast, so disabling a link deletes its cached entry, and a refill carries the mapping's version, so one that read the enabled mapping is rejected. The failure that bites is a hot link, one code taking a flood of traffic, so the cache sits in front and the mapping is replicated.

## Check yourself

:::check[Why is the read served from a cache at the edge?]
A redirect that reaches a central store on every click cannot hold the traffic. The cache keeps the hit fast, and a refill carries the mapping's version, so a refill that read the enabled mapping is rejected after the link is disabled.
:::
