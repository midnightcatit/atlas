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

:::hurry[In a hurry]
A news feed looks like a list and is really a [[fan-out]] problem. One post must reach the feed of every follower, so the read is easy, a list newest first, and the write is the design. Push means copying a post into every follower's feed when it is written, so reads are cheap and writes scale with follower count. Pull means storing the post once and merging the followees' recent posts when the reader opens the app, so writes are cheap and reads do more work. Real feeds use both. A post is written to the store, an event goes to a [[message queue]] keyed by author, and fan-out workers write the post id into each follower's feed in batches. The feed stores ids, never the body, so a delete is one change in one place. The failure that bites is the celebrity: an account with fifty million followers would need fifty million writes for one post, most into feeds never read. So an author above a threshold is marked a pull source, and readers who follow them merge the post in at read time.
:::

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

:::beginner[Like I'm new]
Picture a person with a megaphone and a crowd of followers who each keep a list of what they have been told. When the person speaks, there are two ways to get the message out. You can walk to every follower and write the message on their list. Or you can keep the message in one place and, when a follower wants to catch up, hand them everything the people they follow have said lately. The first is fast for reading and slow for speaking; the second is the reverse.

A real feed uses both. When someone posts, the message is written down once, then workers copy it onto the lists of their followers, so most people just read their own list. That is the push side, and it scales with how many followers the author has. For most accounts, a few hundred followers, that is cheap.

The problem is the rare account with millions of followers. Pushing one of their posts would mean millions of writes, and most of those lists will never be read. So the system does not push for them. It keeps their posts in one place and marks them as a pull source, and when a reader who follows them opens the app, the reader's own list is merged with the recent posts of those few big accounts. That trades a huge write burst for a small amount of work at read time.

The one idea: push posts to most followers so reading is cheap, but for the few accounts too big to push, keep the post once and merge it when the reader arrives.
:::

The hard part is the celebrity, and it follows directly from fan-out being proportional to follower count. A normal account is cheap: a few hundred writes through a queue. An account with fifty million followers is fifty million writes for one post, most into feeds that will never be read. The fix is not to push for those accounts: the post is written once, and readers who follow that account merge it in at read time. That turns a write burst that scales with the largest follower count into a read cost that scales with the number of large accounts a user follows, which is small.

## Check yourself

:::check[Why pull the largest accounts at read time instead of pushing to every follower?]
An account with fifty million followers would need fifty million writes for one post, most into feeds never read. Writing the post once and merging it in at read time turns a write burst into a small read cost.
:::
