---
title: Design replication and partitioning
last_reviewed: 2026-12-14
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP, 2007
  - Diego Ongaro and John Ousterhout, "In Search of an Understandable Consensus Algorithm (Raft)", USENIX ATC, 2014
  - Werner Vogels, "Eventually Consistent", ACM Queue, 2008
---

Replication and partitioning are the two ways a data store grows past one machine. Replication keeps copies of the same data on several machines, so losing one is not losing the data and reads can spread across the copies. Partitioning, or sharding, splits different data across machines, so the data set can grow past one disk and writes can spread. The two combine, each partition is replicated, and the combination is where the whole difficulty sits: a copy is only worth having if it is kept consistent with the others, and the keeping is where every failure mode lives.

:::plain[In plain terms]
One machine has a disk, and when the data outgrows it, you need more machines. There are two ways to use them. Copies: put the same data on three machines so if one dies the data survives, and so three machines can answer reads instead of one. Splits: put different data on different machines so together they hold more than any one could, and writes spread out. Real systems do both, so the data is cut into pieces and each piece is copied. The catch is that a copy has to match the original. If a write lands on one copy and the network drops before the others get it, the copies disagree, and the design has to say whether a read is allowed to see the stale one. That choice, and the machinery that keeps the copies in step, is the entire problem.
:::

## Requirements

Functional:

- Hold a data set larger than any one machine, by splitting it across machines.
- Keep more than one copy of each split, so a machine failure does not lose data.
- Serve reads from copies, and writes to the right copy, under a consistency the application chooses.
- Move data when a machine joins or leaves, without a full stop.
- Offer a consistency contract from strong (single-key, read-your-writes) to eventual.

Non-functional:

- Durability. A confirmed write survives the failure of any one machine, and ideally a whole zone.
- Availability. Reads and writes continue through a node loss, to the extent the chosen consistency allows.
- Consistency. At least read-your-writes, and stronger where the data demands it.
- Latency. A read served from a nearby copy, so the distance costs little.
- Scale. Partition and replicate as the data grows, one piece at a time.

Scale, as a worked example (all illustrative): 10 TB of data that must fit in a store smaller than one disk, over a fleet of 100 nodes. Partitioned into 1000 pieces of about 10 GB each, spread three ways, each piece has a leader and two followers, and a machine failure moves only the pieces that lived on it. The number 1000 is chosen so that each node holds about 10 pieces: enough pieces that a failure scatters the load, few enough that the metadata is small.

## The API

The design is a substrate, so its API is mostly a consistency contract and a small control surface.

```
read(key, consistency)        -> value
write(key, value, consistency)
```

Underneath, the routing and the replication are the interesting parts:

```http
GET /v1/cluster/topology
```

```json
{
  "epoch": 41,
  "partitions": [
    { "range": ["a", "f"], "leader": "node-7", "followers": ["node-19", "node-3"] }
  ]
}
```

The `epoch` is the version of the topology, and a client that caches it refetches when it changes, the same guard the hash ring uses.

## The data model

The metadata is small and the data is large, and they are stored separately.

```
partition_map:  key_range -> { leader, followers[] }        (replicated metadata)
write_log:      per replica, append-only, the source of truth for that replica
replication_log:leader -> followers, in order, the stream of writes
epoch:          the current topology version
```

Each partition has one leader and some followers. The leader takes the writes, appends them to its [[write-ahead log|write-ahead log]], and streams them to the followers, which apply them in the same order. Reads go to the leader, or to a follower for a read that can tolerate being a little behind. The followers exist for durability and for read capacity, and one of them is chosen to become the new leader if the first one fails.

The choice of partitioning scheme is a real decision with two ends:

- Hash partitioning sends a key to a partition by the hash of the key, which spreads keys and load evenly and destroys order, so a range scan across keys becomes a scatter.
- Range partitioning keeps keys in sorted order, so a scan is cheap, and it invites hot spots when many writes land in one range, such as all keys starting with a popular prefix.

The fix for range hot spots is to split or move the busy range, and the fix for hash hot spots is the same problem the hash ring has: one key is one partition. The middle ground is a composite key, hash the first part and range the second, which is what many stores expose.

## The high-level design

The shape is a partitioned, replicated store with a metadata service and a client that knows how to route.

:::figure[replication-topology]

1. The client asks the metadata service for the partition that owns the key, or reads the partition map it cached.
2. It sends the write to the partition's leader.
3. The leader appends to its log, orders the write, and forwards it to the followers along the replication log.
4. Depending on the chosen mode, the leader waits for all followers (synchronous), or just writes locally and lets the followers catch up (asynchronous).
5. Followers apply the write and acknowledge. The leader acknowledges the client once the required number have applied it.
6. Reads are served by the leader, or by a follower when the read may be stale.

:::figure[quorum-bars]

:::figure[hashing-ring]

## Scaling and the hard part

There are two hard parts, and they are different problems wearing one costume.

**Keeping replicas consistent.** A replica lags whenever the network is slow, and the design has to decide what a read sees and what happens when the leader dies. The three shapes are worth naming:

- **Single-leader.** One node takes all writes for a partition and streams them to the followers. Writes are ordered by one node, which makes consistency simple and makes a read from the leader exact. The cost is that the leader is the write bottleneck for its partition, and a scan of every partition's leader is the whole write path.
- **Multi-leader.** More than one node accepts writes, which lowers write latency across regions and lets nodes disagree, so the design now needs conflict resolution. That is more code and more failure modes, and it is worth it only when writes must be accepted in more than one place at once.
- **Leaderless.** Any replica accepts a write, and the client talks to several at once. Consistency comes from a [[quorum]]: write to enough replicas and read from enough that the sets overlap, and the read sees the latest write if the numbers are chosen right. This is what Dynamo does, and it buys availability at the price of a read that may see an older value.

**Failing over.** When a leader dies, a follower must take over, and the danger is two nodes both believing they are the leader, which lets them diverge. The fix is [[raft|consensus]]: a majority of the replicas elect one leader, and a partition without a majority cannot elect one, so it stops accepting writes rather than splitting the data. That is the [[cap theorem|CAP]] trade made concrete: under a partition, the minority side is unavailable for writes, and the majority side continues. The election takes time, which is the availability cost of a consistent leader.

**Rebalancing.** When a node joins or leaves, its partitions move. The move must not stop the store, so it happens one partition at a time: the new owner takes a snapshot from a follower, catches up on the recent log, and the metadata is updated to point at it, and only then is the old copy retired. Moving the metadata atomically is what makes the handoff safe: before the switch the old owner serves the partition, after it the new one does, and there is no window where neither or both answer.

## Failure modes

- **A follower falls behind.** Reads from it are stale, and a failover to it would lose the writes it never applied. A synchronous follower set bounds the loss, and a lagging follower is kept out of the candidate set.
- **The leader dies.** An election promotes a follower with the most complete log. Writes that reached only the old leader and no follower are lost, which is the window the synchronous setting controls.
- **A network partition.** The majority side keeps a leader and keeps serving, and the minority side refuses writes until it rejoins rather than diverge. This is the CAP choice, made per partition.
- **Split brain.** Two nodes both act as leader and both accept writes. This is prevented by requiring a majority to elect, so a side without a majority cannot crown a leader.
- **A read from a stale replica.** A read routed to a follower returns an older value. The read consistency is the guard: read from the leader, or from a quorum, when the latest value is required.
- **A hot partition.** A popular key or a busy range lands on one node and saturates it. Range hot spots are split, and a single hot key is spread by splitting the key, the same fix the hash ring needs.
- **Metadata corruption.** The partition map and the epoch are wrong and the routing sends writes to the wrong node. The metadata is small and replicated through consensus, so it is the last thing to break and the most important to keep exact.

## Trade-offs

The first trade is a single leader against asynchronous replication. Waiting for every follower makes a write durable across nodes and slow, because the write is as slow as the slowest follower. Writing locally and letting followers catch up is fast and risks losing the recent writes on a failover. The synchronous set is the dial between the two, chosen against the data: a payment waits, a metrics counter does not.

The second trade is single-leader against leaderless. A single leader gives a clean order and simple reasoning and a write bottleneck and a failover delay. Leaderless accepts writes anywhere and needs quorums and conflict handling, and it stays available under more failures. The choice is a consistency-versus-availability choice at the partition level.

The third trade is hash against range partitioning. Hash partitioning spreads load and loses order, so a range scan is a scatter-gather. Range partitioning keeps order and invites hot spots. A store that must scan (a time series) picks range, and a store that must spread writes (a key-value cache) picks hash.

The fourth trade is more copies against cost. Each extra replica is more durability and more read capacity and more storage and more network to keep it in step. Three copies is the common default because it survives one failure and still has a majority to elect a leader, and it is the smallest number that does both.

The alternative I did not pick is one big machine with a huge disk, which needs no partitioning and no replication and only copies for backup. It is simpler in every way and it ends at the size of the biggest machine you can rent, and a single machine is a single failure domain. Partitioning and replication are what you buy when that ceiling is too low, and the consistency machinery is the bill.

## Where this leads

This design is module 38, Distributed systems, for the replication, the partitioning, the quorum, and the consensus that elect a leader and keep the copies in step; module 46, Managed data stores, for the relational, key-value, and wide-column stores that put these schemes behind a managed interface; and module 50, Reliability and disaster recovery, for the failover, the multi-zone copies, and the recovery objectives that decide how many replicas and where they live.
