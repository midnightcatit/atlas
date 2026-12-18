---
title: Design a news feed
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Nathan Bronson et al., "TAO: Facebook's Distributed Data Store for the Social Graph", USENIX ATC, 2013
  - DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP, 2007
  - Twitter Engineering, "Timelines at Scale", 2013
---

A news feed looks like a list and is really a [[fan-out]] problem. One post must appear in the feed of every follower. The read is easy: a list, newest first. The write is the design, because an account with millions of followers turns one post into millions of feed writes, while most readers are offline.

:::plain[In plain terms]
A feed is built one of two ways. Push: when someone posts, copy it into every follower's feed, so the read is just reading a list. Pull: store the post once and merge followees' recent posts when the reader opens the app. Push makes reads cheap and writes expensive; pull is the reverse. Real feeds do both.
:::

## Requirements

- A user posts a short item, text with an optional media reference.
- A user sees a feed of items from accounts they follow, newest first by default.
- Following and unfollowing take effect promptly.
- The feed pages by cursor, so a client can scroll back through history.
- Deleting a post removes it from every feed.

Below the line: a ranked option, a cap on feed length, and a stale read of a few seconds are all acceptable. The graph is very uneven: most accounts have a few hundred followers, and a handful have tens of millions.

## Core entities

- **Follow:** an edge, `follower_id` to `followee_id`. Read constantly to decide fan-out, written on follow and unfollow.
- **Post:** the item itself, immutable after creation, keyed by post id with an index by author and time.
- **Feed:** a per-user list of post ids, newest first, capped at a few thousand entries. It stores ids, never the post body, so a delete or edit is one change in one place, and the read skips an id whose post is gone.
- **Timeline entry:** a `(score = created_at, post_id)` pair in the feed, scored so it sorts by time.

## API

The write is a post; the read is a feed.

```http
POST /v1/posts
{ "text": "shipped the thing", "media_id": "m_9182" }
```

```http
GET /v1/feed?limit=20&cursor=eyJ0IjoiMjAyNi0xMi0wMVQwOToxNDowMloifQ
```

The read pages by cursor, not offset, because new posts land at the front and an offset shifts under the reader. The cursor names the last item seen. The follow graph has its own surface, `POST /v1/follows` and `DELETE /v1/follows/{id}`, which is what triggers a fan-out decision.

## High-level design

Fan-out on write, with a pull fallback for the largest accounts.

1. The client posts; the service writes the post to the post store, the source of truth.
2. It publishes a `post.created` event to a [[message queue]], keyed by author id.
3. Fan-out workers read the event, look up the author's followers, and write the post id into each follower's feed in batches.
4. For an author above a follower threshold, the worker skips the fan-out and marks the author a pull source.
5. The feed read merges the precomputed feed with the recent posts of any pull sources the reader follows, and skips ids whose post was deleted or whose author is no longer followed.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The hard part is the celebrity, and it follows directly from fan-out being proportional to follower count. A normal account is cheap: a few hundred writes through a queue. An account with fifty million followers is fifty million writes for one post, most into feeds that will never be read. The fix is not to push for those accounts: the post is written once, and readers who follow that account merge it in at read time. That turns a write burst that scales with the largest follower count into a read cost that scales with the number of large accounts a user follows, which is small.

## Check yourself

:::check[Why pull the largest accounts at read time instead of pushing to every follower?]
An account with fifty million followers would need fifty million writes for one post, most into feeds never read. Writing the post once and merging it in at read time turns a write burst into a small read cost.
:::
