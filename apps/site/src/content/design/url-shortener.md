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

:::hurry[In a hurry]
A URL shortener maps a long address to a short code and redirects the reader fast. It looks trivial, and one number makes it hard: reads outnumber writes by thousands to one, so the redirect is on the hottest path in the system. The whole design is a key-value lookup that answers in single-digit milliseconds at the edge, where the redirect traffic lands. The code has two jobs, unique and unguessable. A counter minted by an [[id service]] gives short codes, but sequential codes are guessable, so the counter is scrambled or the codes are random. The read is served from a cache at the edge, because a redirect that reaches a central store on every click cannot hold the traffic. A long time to live keeps the hit fast, so disabling a link deletes its cached entry. The failure that bites is a hot link, one code taking a flood of traffic, so the cache sits in front and the mapping is replicated.
:::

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

:::beginner[Like I'm new]
Think of a coat-check counter where you hand over a long, awkward description and get a small numbered ticket, and later the ticket brings back your coat with no confusion. Almost everyone is here to hand in a ticket and collect, and very few are here to leave something new. A URL shortener is exactly that, with one twist: the ticket must be hard to guess, so nobody can collect someone else's coat by counting tickets.

The first idea is which side to worry about. Handing out new tickets is rare and can even be a little slow; fetching a coat is constant and must be instant. So the design pours its effort into the fetch, which is why the lookup is copied everywhere the fetch happens, near the people doing it.

The second idea is the ticket itself. It must be unique, so two coats never share one, and it must not be predictable, so no one can walk the numbers and try them all. A plain counter is unique but predictable, so the number is scrambled, or the ticket is random with retries until it is unique.

The third idea is handling a change, like a coat that is no longer available. Because the fetch reads a copy, a change has to reach those copies too. Marking the copy stale, and rejecting a copy that was filled before the change, keeps a retired coat from being handed back.

The last idea is the popular coat that everyone asks for at once. That one ticket becomes a flood, so the copied version sits in front and takes the strain instead of the central desk. The one idea: make the ticket unique and unguessable, serve the fetch from copies near the reader, and keep the whole thing off the central desk on the hot path.
:::

The code has two jobs: unique and unguessable. A counter minted by an id service gives short codes, but sequential codes are guessable, so the counter is scrambled or the codes are random. The read is served from a cache at the edge, because a redirect that reaches a central store on every click cannot hold the traffic. A long ttl keeps the hit fast, so disabling a link deletes its cached entry, and a refill carries the mapping's version, so one that read the enabled mapping is rejected. The failure that bites is a hot link, one code taking a flood of traffic, so the cache sits in front and the mapping is replicated.

## Check yourself

:::check[Why is the read served from a cache at the edge?]
A redirect that reaches a central store on every click cannot hold the traffic. The cache keeps the hit fast, and a refill carries the mapping's version, so a refill that read the enabled mapping is rejected after the link is disabled.
:::
