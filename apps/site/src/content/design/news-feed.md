---
title: Design a news feed
last_reviewed: 2026-12-01
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Nathan Bronson et al., "TAO: Facebook's Distributed Data Store for the Social Graph", USENIX ATC, 2013
  - DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP, 2007
  - Twitter Engineering, "Timelines at Scale", 2013
---

A news feed looks like a list, and it is really a fan-out problem. One person writes a post, and that post has to appear in the feed of every follower. The read is the easy half: a list of posts, newest first. The write is where the design lives, because a person with a hundred million followers has one write that must reach a hundred million feeds, and most of those readers are not online and will not be for hours.

:::plain[In plain terms]
A feed is built two ways, and the choice is the whole design. You can push: when someone posts, you write a copy of the post into the feed of every follower, so the read is just reading a list that is already assembled. Or you can pull: you write the post once, and when a reader opens the app you gather the recent posts of everyone they follow and merge them. Push makes reads cheap and writes expensive; pull makes writes cheap and reads expensive. Real feeds do both, and the trick is deciding which accounts get which.
:::

## Requirements

Functional:

- A user can post a short item, text with an optional image reference.
- A user sees a feed of items from the accounts they follow, newest first by default, with a ranked option.
- Following and unfollowing take effect promptly.
- The feed pages, so the client can scroll back through history.
- Deleting a post removes it from every feed.

Non-functional:

- The feed read is fast, since it is the most common request. A few tens of milliseconds for the first page.
- The write path can lag a little. A post appearing in every follower's feed within a few seconds is acceptable; appearing instantly is not required.
- The system tolerates the read being slightly stale, which is the assumption that makes fan-out on write viable.
- It scales to a very uneven graph, where most accounts have a few followers and a few have millions.

Scale, as a worked example (all illustrative): 500 million users, 200 million daily active, 10 million posts per second at peak on a large event day, an average of 200 followers per account, and a handful of accounts with more than 50 million followers. The average post fans out to 200 feeds, which is a few billion feed writes a second at that post rate, and the celebrity post fans out to 50 million on its own. The asymmetry between those two numbers is the problem.

## The API

The write is a post, and the read is a feed. Both are ordinary REST.

```http
POST /v1/posts
Content-Type: application/json

{ "text": "shipped the thing", "media_id": "m_9182" }
```

```http
HTTP/1.1 201 Created
Location: /v1/posts/p_55231
```

```json
{ "id": "p_55231", "author_id": "u_42", "created_at": "2026-12-01T09:14:02Z" }
```

The read is a cursor page, not an offset page, because new posts arrive at the top and an offset shifts under the reader.

```http
GET /v1/feed?limit=20&cursor=eyJ0IjoiMjAyNi0xMi0wMVQwOToxNDowMloifQ
```

```json
{
  "items": [
    { "id": "p_55231", "author": "u_42", "text": "shipped the thing", "created_at": "2026-12-01T09:14:02Z" }
  ],
  "next_cursor": "eyJ0IjoiMjAyNi0xMi0wMVQwOToxNDowMVoifQ"
}
```

The cursor names the last item seen, which is the stable way to page a list that grows at the front. The follow graph has its own small surface, `POST /v1/follows` and `DELETE /v1/follows/{id}`, which is where the fan-out decision is triggered.

## The data model

Three kinds of data, and they want different stores.

The **social graph** is who follows whom. It is a set of edges, read constantly to decide fan-out and written on follow and unfollow. It fits a relational store with a table of `follows(follower_id, followee_id)` and an index each way, or a graph store built for exactly this lookup. At the scale above, a single relational primary cannot hold it, so it is partitioned by user id, with the follower list of a user cached.

```
follows:  follower_id  followee_id  created_at
          (follower_id, followee_id) primary key
          index on followee_id  -- who follows me, for fan-out
```

The **posts** are the items themselves, written once and read many times, immutable after creation. They go in a store keyed by post id, with a secondary index by author and time for the profile page.

```
posts:  post_id  author_id  text  media_id  created_at  deleted
        post_id primary key
        index (author_id, created_at desc)
```

The **feed** is the materialized list, and it is the interesting one. For each user it is an ordered list of post ids, newest first, capped at a few thousand entries so it does not grow without bound. It is written on every fan-out and read on every open. A wide-column store or a sorted set in a cache serves it well, because the access is "read the top N by time" and "insert at the front", and both are cheap when the store keeps the list sorted by key.

```
feed:{user_id}  ->  [ (score = created_at, post_id), ... ]   capped, newest first
```

The feed stores ids, not full posts. The post body is fetched on read from the post store and cached, so a deleted or edited post is one change in one place rather than a rewrite of millions of feed entries.

## The high-level design

The core decision is fan-out on write, with a pull fallback for the accounts whose fan-out would be too large.

:::figure[replication-topology]

The write path:

1. The client posts. The service validates and writes the post to the post store, which is the source of truth.
2. It publishes a `post.created` event to a [[message queue]], keyed by author id.
3. Fan-out workers consume the event, look up the author's follower list, and write the post id into each follower's feed, in batches.
4. For an author with a very large follower list, the worker does not fan out to everyone. It marks the author as a pull source and stops.
5. The feed read merges the precomputed feed with the recent posts of any pull sources the reader follows.

The read path:

1. The client asks for the feed with a cursor.
2. The service reads the precomputed feed for the user, the top N ids.
3. It looks up the recent posts of the pull sources the user follows, merges them by time, and takes the top N.
4. It hydrates the ids into post bodies from the post cache, falling back to the store.
5. It returns the page and the next cursor.

This is the hybrid that every large feed converges on. The push side makes the common read a single list fetch. The pull side keeps a celebrity's single post from becoming fifty million writes.

:::figure[hashing-ring]

## Scaling and the hard part

The hard part is the celebrity problem, and it is a direct consequence of the fan-out being proportional to the follower count.

A normal account with 200 followers is cheap to fan out: 200 writes, spread across a queue and a few workers. An account with 50 million followers is 50 million writes for one post, which arrives as a single event and becomes a burst that no amount of workers can absorb without a spike. Pushing it would also write the same post into 50 million feeds, most of which will never be read, which is pure waste.

The fix is to not push for those accounts. The threshold is a follower count, and above it the author is a pull source: the post is written once, and every reader who follows that author merges it in at read time. The read cost goes up by one lookup per pull source the reader follows, which is small because a reader follows few celebrities. The push and pull split turns a write burst that scales with the largest follower count into a read cost that scales with the number of large accounts a user follows, which is a number you control.

The rest of the scaling is standard and worth naming:

- **Fan-out throughput.** Fan-out is a stream of independent writes, so it runs as a fleet of workers reading a partitioned queue. Partition by author id so one author's events go to one worker in order, and scale workers by adding consumers. The queue absorbs a spike and the workers drain it, which is the buffer that makes the write path elastic.
- **Feed storage.** Feeds are the largest data set, so they are partitioned by user id and capped in length. The cap is a design choice: a feed holds the last few thousand post ids, and older history is assembled on demand from the post store by author and time.
- **The hot reader.** A user who opens the app constantly reads the same feed. The top of the feed is cached, and the cache is invalidated by the fan-out write, so the common read never touches the store.
- **The follower list of a celebrity.** Pulling a celebrity's recent posts is a hot read. Their recent-post list is cached and replicated, because millions of readers ask for the same small list.

## Failure modes

- **Fan-out lag.** A worker backlog means a post is late to some feeds. The queue depth is the metric, and the fix is more consumers. Because the read tolerates staleness, a lag of seconds is invisible to users.
- **A lost fan-out event.** If the queue loses an event, some feeds never get the post. The queue is durable, so the event survives a worker crash, but a poison event that crashes the worker must go to a [[dead letter queue]] rather than block the partition, and be retried by hand.
- **A stale feed after unfollow.** The precomputed feed still holds posts from an account the user just unfollowed. The read filters against the current follow set, so the entry is dropped on read even though it sits in the list.
- **A deleted post.** The post is marked deleted in the post store, and the feed stores only ids, so the read skips it. This is why the feed does not copy the body: deletion stays a single write.
- **A cache that goes cold.** A feed cache eviction on a large account sends a burst to the store. The cache is rebuilt from the same capped list, and the store is sized for the rebuild rate, but the eviction of the top of a popular feed is a spike to watch.
- **A read that fans out too far.** A user who follows thousands of pull sources pays a lookup per source on every read. The read caps the number of sources it consults and degrades to a partial feed rather than timing out.

## Trade-offs

The push side trades storage and write cost for read speed. Every follower's feed holds a copy of the post id, so storage grows with the product of posts and followers, and a single post becomes many writes. What you buy is a read that is one list fetch and no merge, which is the request you serve most.

The pull side trades read cost for write cost. The post is written once, so the write is cheap and the storage is minimal, and every read pays to merge the sources. What you buy is that the celebrity problem disappears from the write path.

The alternative I did not pick is pure pull for everyone, with no materialized feeds. It is simple, the write is always cheap, and it means every feed open reads the recent posts of every account the user follows and merges them. For a user following a few hundred accounts that is hundreds of reads per open, and it scales with the follow count rather than the number of large accounts. Pure push is the other extreme, and it breaks on the first account with a very large follower count. The hybrid is what is left when both extremes fail.

The ranking question is a separate trade and worth flagging. A chronological feed is cheap and explainable: the order is the time, and there is no model to run. A ranked feed runs a model over candidate posts to predict what the reader wants, which needs the candidates gathered first, so it sits on top of the same fan-out. Ranking adds a scoring pass on every read and a feedback loop for training, and it is a product decision as much as an engineering one.

## Where this leads

The news feed is module 37, Databases and data modeling, for the graph, the post store, and the materialized feed that is a denormalization you make on purpose; and module 38, Distributed systems, for the fan-out, the partitioning, and the consistency you accept so the read can be fast.
