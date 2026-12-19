---
title: How a graph database works
last_reviewed: 2026-12-16
references:
  - Neo4j documentation, neo4j.com/docs
  - Robinson, Webber, and Eifrem, Graph Databases, O'Reilly, 2015
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A [[graph database]] stores nodes and the edges between them, and it answers a traversal directly. Start at a node, follow its edges, and reach the neighbours, each hop a stored pointer rather than a join. That is the shape of a question like friends-of-friends or a fraud ring, where the relationships are the point.

:::hurry[In a hurry]
A [[graph database]] stores nodes and the edges between them and answers a traversal directly: start at a node, follow its edges, and reach the neighbours. A relationship is a stored pointer on the node, so a hop is a lookup in that node's own [[adjacency list]], not a probe into a global index, and a multi-hop query costs the edges it touches rather than the size of the table. That is why friends-of-friends or a fraud ring is cheap here and expensive in [[SQL]], where each hop is a join whose cost grows with the table. The failure that bites is a supernode, a node with millions of edges, which makes one hop fan out to millions of neighbours and times out a query that looked cheap. The graph also does not shard cleanly: either it is replicated on every node and reads scale, or it is partitioned by node and every edge that crosses a cut pays a network hop. The trade-off is a bounded traversal depth, since on a connected graph two hops can already reach most of it.
:::

:::plain[In plain terms]
A graph database keeps things and the links between them. To answer "who is connected to this one", it follows the links from thing to thing, instead of searching a whole table for each step.
:::

## Requirements

### Above the line

- Store nodes and typed, directed edges.
- Traverse from a node over its edges.
- Answer a multi-hop query without a join per hop.

### Below the line

- Keep a hop a pointer follow, not a scan.
- Scale reads across replicas.
- Bound a traversal so it cannot explode.

## Core entities

- **Node:** an entity with properties.
- **Edge:** a typed, directed link between two nodes.
- **[[Adjacency list]]:** the edges attached to one node.
- **Property:** a field on a node or an edge.
- **Traversal:** the walk from a start node over edges.

## API

The interface is a pattern match over the graph, not a join. You name the shape of the path you want.

```text
MATCH (a:User {id: 42})-[:FOLLOWS]->(b)-[:FOLLOWS]->(c)
RETURN c
```

Each arrow is one hop, and each hop follows a stored pointer.

## High-level design


:::beginner[Like I'm new]
A graph database is for data that is mostly about connections: who knows whom, which accounts paid which, what links to what. It stores the things as nodes and the connections between them as edges, and its strength is following those connections.

The key difference from a normal database is how a hop is done. To find a node's neighbours, a graph database keeps the list of that node's edges right with the node, so it just reads the list. A [[relational database]], by contrast, has to match tables together, and the cost of that grows as the tables grow. So a question like friends of friends, or a chain of payments, is a quick few hops in a graph store and a slow, growing cost in a relational one.

Two things go wrong. A single node with an enormous number of edges, a celebrity or a shared account, makes one hop suddenly fan out to millions of neighbours. And a graph is awkward to spread across machines, because a connection that crosses a machine boundary costs a network trip, so either the whole graph is copied onto each machine for fast reads or it is split and some hops get slower. Because a few hops can reach a large part of a connected graph, the depth of a search is usually capped. Think of following a chain of introductions in a room: easy for a few steps, but the person everyone knows is a bottleneck, and someone across the room takes a walk to reach. The one idea to carry: follow the stored connections, and bound how far you follow.
:::
1. The query names a start node and a path shape.
2. The engine looks the node up and reads its adjacency list.
3. It follows each edge to the next node, one hop at a time.
4. It reads node properties as it goes and returns the matches.
5. The graph is replicated, so reads can spread over copies.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The pointer is the design: a relationship is stored on the node, so a hop is a lookup, not a probe into a global index, and the cost tracks the edges you touch. That makes a few hops cheap and a join-heavy [[SQL]] plan expensive, because each SQL hop scans a growing table. The cost is sharding: a graph does not split cleanly, so either replicate the whole graph on every node and scale reads, or partition by node and pay a network hop per crossing. Watch a supernode whose edge list is huge, and cap the traversal depth.

## Check yourself

:::check[Why is a graph cheap for a few hops and a SQL join expensive?]
A relationship is stored on the node, so a hop is a lookup, not a probe into a global index. A join-heavy SQL plan instead scans a growing table for each hop, so its cost climbs with the data, while the graph does not split cleanly across shards.
:::
