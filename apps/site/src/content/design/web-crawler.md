---
title: Design a web crawler
last_reviewed: 2026-12-14
references:
  - Allan Heydon and Marc Najork, "Mercator: A Scalable, Extensible Web Crawler", World Wide Web, 1999
  - Olston and Najork, "Web Crawling", Foundations and Trends in Information Retrieval, 2010
  - IETF, RFC 9309, Robots Exclusion Protocol, 2022
  - Junghoo Cho and Hector Garcia-Molina, "Effective Page Refresh Policies for Web Crawlers", ACM TODS, 2003
---

A web crawler starts from a few seed pages, follows the links it finds, and downloads page after page, building a copy of the web. The hard parts are not the download. They are deciding what to fetch next, not fetching the same page twice, not hammering one site, and coming back to the pages that changed. It is a graph traversal at a scale where the graph is enormous, moves under you, and belongs to other people whose servers you must not overload.

:::plain[In plain terms]
A crawler is a robot that reads web pages and writes down the ones it has not seen. It starts with a short list of addresses, fetches each page, reads the links on it, and adds the new addresses to the list, over and over. Three things make it hard. First, the list grows to billions of addresses, so deciding what to fetch next is a job of its own. Second, the same page is reached by many links and reached again by others, so it must remember what it already did. Third, every request hits someone else's server, so it has to ask politely, slowly, and honor the rules a site publishes about who may read it. Keep those three straight and the rest is ordinary.
:::

## Requirements

Functional:

- Start from seed URLs and discover new URLs by following links.
- Fetch each page and store its content durably.
- Honour `robots.txt` and any crawl delay a site asks for.
- Fetch each URL once, and avoid infinite loops and crawler traps.
- Re-crawl pages over time so the copy stays fresh.
- Order the work by priority, so important or fast-changing pages come back sooner.

Non-functional:

- Politeness. Limit the request rate per host, so no site is overwhelmed.
- Scale. Crawl billions of pages with a frontier that holds a large queue of pending work.
- Deduplication. Do not fetch or store the same content twice.
- Freshness. Recrawl on a schedule matched to how often a page changes.
- Robustness. The web is hostile: malformed HTML, redirect loops, traps, and dead links.

Scale, as a worked example (all illustrative): 1 billion pages, an average of 500 KB each, so about 500 TB of raw content, which is why the body goes to object storage and only metadata stays in the store. Crawling a billion pages in a month is about 400 pages a second sustained, spread over many workers, and the per-host politeness rule is the constraint that stops one fast site's links from being fetched all at once.

## The API

A crawler is mostly internal. The surfaces a person touches are the seed list and the status.

```http
POST /v1/seeds
Content-Type: application/json

{ "urls": ["https://example.com/", "https://news.example.org/"], "priority": 5 }
```

```http
GET /v1/status
```

```json
{ "frontier_size": 48213004, "pages_fetched": 91023311, "hosts_paused": 12, "avg_fetch_ms": 184 }
```

The one interface that is not internal is the site's own: `robots.txt`, fetched once per host and obeyed. RFC 9309 defines it, and it is the crawler's contract with the sites it visits.

## The data model

Five kinds of state, and they want different stores.

```
frontier:      priority queue of URLs to fetch, split into per-host queues
seen_urls:     canonical_url -> { last_fetched_at, content_hash, status }   (approximate set)
page_store:    content_hash -> body   (dedup: identical bodies stored once)
link_graph:    from_url -> [to_url, ...]   for ranking
recrawl:       url -> next_fetch_at, change_rate
```

The **frontier** is the interesting one. It is not a single queue. It is layered: front queues ordered by priority, and back queues, one per host, each with its own ready time so a host is only fetched when its delay has passed. The scheduler takes a URL from a front queue, drops it into the back queue for its host, and a worker pulls a URL only from a host whose timer has elapsed. This two-level shape is what makes priority and politeness coexist.

The **seen set** maps a canonical URL to what happened to it. Canonicalization matters before anything else: `http` and `https`, a trailing slash, `www`, and query parameter order are normalized so the same page is one entry, not five. At a billion entries the set does not fit in memory as an exact table, so it is kept as a Bloom filter per shard, which can say "definitely not seen" for certain and "maybe seen" with a small false-positive rate, and the false positive costs one skipped page, which is an acceptable loss.

The **page store** keeps the body in object storage keyed by the hash of the content. Keying by content hash means two URLs with identical bodies store one copy, which is common on the web, and the object store tier is module 44, Cloud storage.

## The high-level design

The crawl is a loop around the frontier.

:::figure[http-request-path]

1. Seed URLs are inserted into the frontier.
2. The scheduler picks a host whose politeness timer has elapsed, and a URL from that host's queue.
3. A fetcher retrieves `robots.txt` for the host if it has not, checks the URL is allowed, and fetches the page.
4. The parser extracts links and the page's text, and stores the body in object storage keyed by content hash.
5. Each extracted link is canonicalized and checked against the seen set. A URL not seen is inserted into the frontier; one already seen is dropped.
6. The recrawl schedule is updated from how often the page has changed.

Steps 3 through 6 run as a fleet of independent workers. Each worker handles one host at a time, which is what keeps politeness local: a worker that owns a host knows when the host's delay is up, and no two workers fetch the same host at once.

:::figure[stream-partitions]

## Scaling and the hard part

The hard part is politeness and deduplication at a scale where neither is cheap, and the second hard part is freshness.

**Politeness.** The web belongs to other people, and a crawler that ignores that gets blocked, or worse, becomes a small denial of service. The rule is a minimum delay between requests to one host, and the frontier is organized around that rule rather than around raw throughput. The two-level frontier makes it structural: a host's back queue only releases a URL when its timer allows, so the per-host rate is capped by construction and the fleet's throughput is the sum across hosts. The cost is that the crawl is slower than the network allows, which is the price of being allowed to crawl at all.

**Deduplication.** Two problems hide under one word. The same URL is reached many times, so the seen set must answer quickly whether a URL was fetched, and it must fit in memory, so it is a Bloom filter or a distributed set. The same content sits at many URLs, so storage keys on the content hash, and near-duplicate pages are found with a similarity hash such as a simhash, which lets the crawler skip a page whose content is almost the same as one it already has.

**Traps and loops.** A crawler trap is a site that generates links forever, often a calendar or a session id in the URL, and a naive crawler will fetch until it is stopped. The defenses are a maximum crawl depth, a cap on pages per host per run, filters for URL patterns that look generated, and the canonicalization that strips session ids. This is not a tuning matter: a trap on a busy crawl is an outage of the crawler.

**Freshness.** A copy is only useful if it is current, and a page cannot be refetched as often as it changes without waste. The recrawl interval is set from the page's observed change rate: a page that changed every time it was fetched gets a short interval, and one that never changed gets a long one. Cho and Garcia-Molina framed this as estimating the change rate and scheduling the next fetch to maximize freshness under a fixed fetch budget, which is exactly the trade a large crawl faces.

**The link graph.** Ranking is a second pass over the edges, and it is a large batch job. The crawler writes edges as it goes, and a ranking job reads them to compute a score such as PageRank. Keeping the graph out of the fetch path is deliberate: the fetcher should not wait on ranking.

## Failure modes

- **A crawler trap.** A host generates unbounded unique URLs. Depth limits, a per-host page cap, and URL pattern filters stop the crawl, and the host is slowed or dropped.
- **A host that goes down mid-crawl.** Fetches fail with a timeout or an error. The URL is retried with backoff a bounded number of times, then parked, so one broken host does not consume the fleet.
- **A site blocking the crawler.** A 403 or a rate-limit response is a signal to slow down or stop for that host. Continuing to hammer it turns a soft block into a hard ban.
- **Content that changes between fetches.** The body is stored twice under two hashes, so dedup sees two versions. This is expected, and the recrawl schedule records the change rather than fighting it.
- **A poisoned frontier.** Spam or spam links flood the queue with low-value URLs. A priority score and a per-host budget keep the spam from crowding out the good pages.
- **A seen-set false positive.** A Bloom filter says a URL is seen when it is not, so a page is skipped. The rate is small and bounded by the filter size, and the page is usually reached again by another link.
- **The frontier grows unbounded.** Discovery outruns fetching and the queue fills its store. The frontier is persisted in a store sized for the pending set, and the inflow is rate-limited when the queue is too deep.

## Trade-offs

The first trade is breadth against priority. A breadth-first crawl fetches in round-robin across hosts, which spreads the load politely and delays the important pages. A priority crawl fetches the important pages first and risks hammering a site that happens to be important. The frontier blends the two: priority decides the order within the politeness envelope.

The second trade is exactness against memory in the seen set. An exact set never skips a page and needs memory proportional to the number of URLs, which at a billion URLs is large. A Bloom filter fits in far less memory and skips a small fraction of unseen pages, which is the cheaper error of the two. A crawler that must never skip picks the exact set and pays the memory.

The third trade is freshness against politeness. Fetching a page more often keeps the copy current and spends more of the host's allowance, which is a request the site asked you not to make so often. The change rate estimates resolve it: fetch as often as the page actually changes, no more.

The alternative I did not pick is to fetch on demand, when a user asks for a page, rather than running a continuous crawl. On-demand fetching is always current for the page in hand and gives no index to search, no link graph to rank, and no control over the load it puts on sites. A crawler is the structure that turns that scattered fetching into a copy of the web, and the cost is that the copy is always a little behind.

## Where this leads

The web crawler is module 32, Algorithms and data structures, for the priority queue and the graph traversal at the heart of the frontier; module 38, Distributed systems, for the partitioning of hosts across workers and the deduplication that keeps one URL from being fetched twice; module 40, Web, APIs, and protocols, for the HTTP fetches, the redirects, and the `robots.txt` contract; and module 44, Cloud storage, for the object store that holds the page bodies keyed by content hash.
