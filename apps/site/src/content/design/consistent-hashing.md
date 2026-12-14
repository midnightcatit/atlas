---
title: Design consistent hashing
last_reviewed: 2026-12-14
references:
  - David Karger, Eric Lehman, Tom Leighton, Rina Panigrahy, Matthew Levine and Daniel Lewin, "Consistent Hashing and Random Trees", STOC, 1997
  - DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP, 2007
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 1, 2020
---

A hash ring answers one question for a key and a fleet: which server owns this key? The naive answer, hash the key modulo the number of servers, works until the number of servers changes. Add one server and almost every key moves. Consistent hashing is the fix: place servers and keys on a circle, give each key to the next server clockwise, and a change in membership moves only the keys next to the changed server.

:::plain[In plain terms]
You have a set of keys and a set of servers, and every key has to live on one server so a lookup knows where to go. Modulo the server count is the obvious rule, and it breaks on the first resize: change the count by one and the key that was on server 3 is now on server 0, and so on for most keys, so a single new machine triggers a mass migration. Consistent hashing avoids that by arranging servers on a circle and giving each key to the next server clockwise. Adding a server inserts one point on the circle, so only the keys between the new point and the previous one move. Removing a server is the reverse. The cost is a circle to maintain and a lookup that walks it, and the win is that growth moves a little data, not all of it.
:::

## Requirements

Functional:

- Map a key (a cache key, a user id, a document id) to one server in a fleet.
- Survive a membership change: adding or removing a server moves only a fraction of keys.
- Support replication, so a key is held by more than one server, each the next one clockwise.
- Weighted capacity, so a larger server takes a larger share of keys.
- Expose the mapping so a client or a router can compute it without a central lookup on every request.

Non-functional:

- The mapping is uniform, so no server gets a wildly larger share by accident.
- Rebalance moves as little data as possible and completes without downtime.
- The scheme tolerates nodes joining and leaving at any time, including a crash.
- Lookup is cheap, a hash and a walk on the circle, because it is on the request path.

Scale, as a worked example (all illustrative): 100 servers in a cache tier, 100 million keys, and a churn of a few nodes a day as machines are replaced. The naive modulo moves nearly all 100 million keys on one change. Consistent hashing with virtual nodes moves about 1 percent, which is the difference between a quiet maintenance task and an outage.

## The API

The ring is usually a library, not a service, and its contract is small:

```
ring.add(node_id, capacity)
ring.remove(node_id)
ring.owner(key)          -> node_id
ring.replicas(key, n)    -> [node_id, ...]
```

The hash function is part of the contract. `owner(key)` hashes the key to a point with a stable hash such as `sha1` reduced to a 32-bit ring position. The same key must land on the same point on every client, so the hash function is versioned and never changed in place: a change is a new ring, not a parameter.

A service that must expose the ring over the wire, because clients cannot compute it, adds an internal endpoint:

```http
GET /v1/ring/owner?key=user:42
```

```json
{ "owner": "node-7", "replicas": ["node-7", "node-19", "node-3"], "ring_version": 41 }
```

The `ring_version` lets a client cache the ring and refresh only when it changes.

## The data model

The ring is a sorted map of positions to nodes. Each node appears not once but many times, at positions taken from hashing `node_id` combined with a counter. Those repeated points are [[virtual node|virtual nodes]], and they are the thing that makes the scheme uniform.

```
ring:  SortedMap<position, node_id>
       position = hash(node_id + "#" + vnode_index)   vnode_index in 0..V-1
```

A node with one point owns the arc from its point to the next, which for a small fleet is a very uneven share: one unlucky node can own half the circle. `V` virtual points per node even the share out, because the arcs of one node are scattered around the circle rather than gathered in one place. A useful starting point is a few hundred virtual nodes per physical node, and more for a more uniform spread.

To find the owner, hash the key to a position and take the first node clockwise:

```
owner = ring.ceilingEntry(hash(key)).value
```

Replicas are the next `n` distinct nodes clockwise from the key's position, skipping positions that belong to a node already chosen, so a key's copies land on different machines by construction. This is the same structure a hash ring in a peer-to-peer system uses, and the same one Dynamo and Cassandra built their partitioning on.

## The high-level design

The ring is a value every participant agrees on, and the design is mostly about how that value is built and shared.

:::figure[hashing-ring]

1. Every node computes the same ring from the same membership list and the same hash function. The ring is deterministic, so no node has to ask anyone for the mapping.
2. A membership service is the source of truth for the node list. It is small, and it is the only shared state.
3. Nodes gossip or subscribe to membership changes, so a join or a leave reaches every node quickly.
4. A client hashes its key, walks its local copy of the ring, and sends the request to the owner.
5. For replication, it sends the request to the key's owner and the next `n-1` nodes clockwise.

The membership service is the piece to keep small and fast. It does not store keys and it is not on the request path; it only publishes the set of nodes. When the set changes, each node recomputes the ring locally, which is a pure function of the node list, so there is no ring to ship around, only a list.

A managed cache or key-value store already hides this ring inside it, so the common case is to rent the ring rather than build it. That tier is module 46, Managed data stores. You build a ring yourself when you run the sharding: a cache fleet, a sharded store, a peer-to-peer system, or a client-side router that must pick a shard without asking a central directory.

## Scaling and the hard part

The hard part is keeping the ring uniform and cheap to rebalance while traffic is hot.

**Uniformity.** With one point per node, the arcs are wildly unequal, and the node with the biggest arc gets the most traffic. Virtual nodes fix the average by scattering each node's arcs, but they do not fix the tail: the largest arc among many small arcs still carries more than its share. The number of virtual nodes trades memory (a bigger ring map) for a smaller maximum arc, so it is a tuning knob, and the metric to watch is the worst-case share, not the mean.

**Rebalancing.** When a node joins, it takes keys from the nodes whose arcs it lands inside, which is a small set. The data has to move, and moving it without downtime means the new node asks its neighbours for the keys it now owns rather than pulling them away, so both hold the key briefly and the old holder deletes it once the transfer is confirmed. The transfer rate is a limit: move too fast and the neighbours are saturated, so the rebalance is throttled and watched.

**Replication and consistency.** The replicas of a key are the next `n` nodes clockwise, so a key's copies are spread across the circle. A write goes to all replicas, and a read may be served by any. The number of replicas that must agree is a [[quorum]], which is what decides whether a read sees the latest write. This is where the ring meets consistency: the ring decides which nodes hold the key, and the quorum decides how many must answer. That trade is the subject of the replication design.

**The hot key.** Hashing spreads many keys evenly and does nothing for a single key that gets most of the traffic. One key is one arc, and one arc is one owner. The fixes are to split the hot key by prefixing it with a bucket index and summing the buckets, or to replicate the hot key to several nodes and let any serve it. Consistent hashing solves the distribution of many keys across few nodes; it does not solve one key across many requests.

## Failure modes

- **A node crashes.** Its arcs fall to the next nodes clockwise, which inherit both the keys and the traffic. A crash is a rebalance, and it happens without warning, so the neighbours must have headroom for the share they inherit.
- **A ring version skew.** Two clients hold different rings and disagree about an owner, so a write goes to one node and a read to another. The `ring_version` is the guard, and a client that sees a version bump refetches before it routes.
- **An uneven ring.** Too few virtual nodes leave one node owning a large arc and taking the hottest traffic. The worst-case share is the metric, and more virtual nodes is the fix.
- **A rebalance stampede.** A node reboots and its keys move; if several nodes join at once, a large fraction of keys moves at once. Membership changes are rate-limited, and the transfer is throttled.
- **The membership service as a bottleneck.** If every request read the ring from the service, the service would be the hot path. The ring is cached locally and refreshed on change, so the service is read rarely.
- **A near collision on a virtual node.** Two nodes land on nearby positions and their arcs interleave badly. The counter in the virtual-node hash makes the positions independent, and a large enough `V` makes the case rare.

## Trade-offs

The first trade is a circle for a modulo. The modulo is one arithmetic operation and needs no shared state, and it moves every key on a resize, so it fits a fixed fleet: a set of shards you never add to. The circle needs a ring to maintain and a membership list to agree on, and it moves a small fraction on a resize, so it fits a fleet that changes.

The second trade is the number of virtual nodes. More of them make the ring more uniform and grow the ring map and the memory each client holds. Fewer of them are cheap and leave the worst-case share high. The number is chosen against the fleet size and the tolerance for an uneven split.

The third trade is the hash function. A fast, non-cryptographic hash is cheap and gives a good enough spread; a cryptographic hash costs more and resists a key chosen to collide onto one node, which matters when a client can name its own keys. The choice is between speed and resistance to a deliberate hot spot.

The alternative I did not pick is a central directory that maps every key to a node. It is exact and simple to reason about, and the directory becomes the bottleneck and the single point of failure, and it does not shrink the problem at all: it just moves the lookup. Consistent hashing replaces the directory with a shared function, which is the point.

## Where this leads

Consistent hashing is module 38, Distributed systems, for the partitioning and the quorum that decide which nodes hold a key and how many must answer; module 32, Algorithms and data structures, for the sorted map and the circular walk behind the ring; and module 46, Managed data stores, for the cache and store tiers that rent this ring instead of building it.
