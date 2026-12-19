---
title: Design a leaderboard
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Redis Documentation, "Sorted sets", 2024
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 2, 2022
  - Rajaraman and Ullman, Mining of Massive Datasets, Cambridge University Press, 2011
---

A leaderboard ranks millions of players by score in real time. Every game result updates a player's score, and the board must return the top players and a player's own rank quickly, even as scores change constantly. The design is a score-ordered structure per board, sharded by board, with the ranks derived from it.

:::hurry[In a hurry]
A leaderboard ranks millions of players by score in real time. A score-ordered structure makes the top N a range and a rank an index lookup, both fast, and ties are broken on a stable key so the order does not jump between reads. A global board is sharded, with a merged top list kept at the head so the top N does not read every shard, and a player's global rank sums, across shards, the count of scores above the player and the count of equal scores that sort ahead on the tie-break key. The failure that bites is a hot board: one popular board takes all the writes, so score updates queue up and the board goes stale for everyone watching it, which is why updates are batched and the board is replicated for reads. The trade-off is that a rank on a huge board costs a partial scan of the shards, so the top list and the rank are served by different paths.
:::

:::plain[In plain terms]
A leaderboard shows who is winning, and where you stand. Scores change all the time as people play, and the board has to update fast and still answer "who is first" and "what is my rank". It keeps players in score order so those two questions are quick.
:::

## Requirements

- Update a player's score on each result.
- Return the top N players quickly.
- Return one player's rank quickly.
- Handle millions of players per board.
- Keep the board fresh as scores change.

Below the line: per-period boards, friends-only boards, and ties. The score is a single number, so the structure is a sorted set. Reads are frequent and the write is a single score update, so the design keeps both cheap.

## Core entities

- **Board:** a ranked set of players, one per scope.
- **Player:** a user with a current score.
- **Score:** the number the board sorts by.
- **Rank:** the position of a player in the board.

## API

```http
POST /v1/boards/{id}/scores   { "player": "u_9", "score": 4200 }
GET  /v1/boards/{id}/top?n=10
GET  /v1/boards/{id}/rank?player=u_9
```

The score write updates the player's entry. The top read returns the first N, and the rank read returns one player's position.

## Deep dives


:::beginner[Like I'm new]
A leaderboard shows players ordered by their score, and it has to answer two questions fast: who is at the top, and where does this player sit. Both are easy if the players are kept in score order, because the top of the list is just the first few and a player's place is just their position in the list.

The way to keep it fast is to store players in a structure that stays sorted by score as scores change, so finding the top players or a player's place does not mean sorting everyone each time. When two players have the same score, the order between them is settled by a fixed rule, so the board does not shuffle back and forth between two looks.

At a large scale one machine cannot hold every player, so a global board is split into parts, with a short list of the overall leaders kept on top so the very top is quick to read. A single player's overall place is worked out by combining, from every part, how many players are ahead of them. The thing that hurts is a single popular board taking all the writes at once, so score updates are grouped together and the board is copied for reading. Think of a race results board split across several sheets: the top few are copied onto a single sheet for everyone to see, and a runner's overall place is found by counting on each sheet. The one idea to carry: keep players in score order, settle ties with a fixed rule, and keep a merged top list for the crowd.
:::
Three rungs, from what to know to what actually bites in production.

## Final design

The board is a score-ordered structure, and a [[redis]] sorted set is the natural fit: it keeps members ordered by score, so the top N is a range and a rank is an index lookup, both fast. A global board is sharded, with a merged top list at the head, so the top N does not read every shard. A shard rank is local, so a player's global rank sums, across shards, the count of scores above the player and the count of equal scores that sort ahead on the tie-break key. The failure that bites is a hot board, one leaderboard taking the writes, so score updates are batched and the board is replicated for reads.

## Check yourself

:::check[Why does a global rank sum across shards rather than read one store?]
A global board is sharded, so a rank is local to a shard. A player's global rank sums, across shards, the count of scores above theirs and the equal scores that sort ahead on the tie-break key, and a merged top list heads the board.
:::
