---
title: Design online chess
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Chess.com, "How Chess.com scales", 2020
  - FIDE, "Laws of Chess", 2023
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Leslie Lamport, "Time, Clocks, and the Ordering of Events", CACM, 1978
---

Online chess matches players, enforces the rules, and keeps game state consistent. Two players take turns over a connection that can drop, the moves must be applied in one agreed order, and the game state must be identical on both sides and on the server. The design is a matchmaker, an authoritative game state, and a durable move log.

:::hurry[In a hurry]
Online chess matches players, enforces the rules, and keeps the game state consistent. Two players take turns over a connection that can drop, the moves must be applied in one agreed order, and the game state must be the same on both sides and on the server. The server is the authority: it holds the position, validates every move, applies it in one order, and broadcasts the result, so a client that lies about the position is overruled. The move list is the durable record, and the position is derived from it, so a reconnect is a replay and a disputed game can be reviewed move by move. The failure that bites is the duplicate or out-of-order move: a client retries after a timeout and sends the same move twice, so each move carries a [[sequence number]] and the server accepts only the next one, which makes the write idempotent. The clock is advanced by the server, never the client, because the client's clock cannot be trusted.
:::

:::plain[In plain terms]
Two people play chess over the internet. The server is the referee: it checks each move against the rules, applies it in order, and tells both players the new position. If someone disconnects, the game is preserved and resumes, and the clock keeps its own account of time.
:::

## Requirements

- Match two players of similar skill.
- Enforce the rules: legal moves, check, checkmate, and the clock.
- Apply moves in one agreed order and reject illegal ones.
- Keep both clients and the server in the same state.
- Survive a disconnect and resume the game.

Below the line: ratings, chat, and spectating. The game is small and turn-based, so the design is state and ordering, not throughput. The server is authoritative; a client cannot be trusted to report its own state.

## Core entities

- **Game:** one match, with two players and a position.
- **Move:** a legal change to the position, with a [[sequence number]].
- **Position:** the board state, derived from the move list.
- **Clock:** the remaining time per player, advanced by the server.

## API

```http
POST /v1/games            { "opponent": "auto" }
POST /v1/games/{id}/moves { "move": "e2e4", "seq": 12 }
```

```json
{ "seq": 13, "fen": "...", "turn": "black", "clock": { "white": 280, "black": 300 } }
```

The move carries the expected sequence number, so an out-of-order or duplicate move is rejected. The server returns the new position and clock.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Picture two people playing chess by post, with a referee in the middle who reads every move before it is allowed. Neither player can move on their own; they send the move to the referee, who checks it against the rules, updates the position, and tells both of them the new board. Because the referee is the only one who ever changes the board, the two players always agree on the position, and a player who sends a nonsense position is simply ignored.

That is an online chess server. The referee keeps the current board and the full list of moves that led to it. The board is not stored on its own; it is worked out by replaying the moves, so if the connection drops, the player reconnects and the referee replays the game to catch them up. It also means a disputed game can be reviewed move by move.

The problem that bites is the repeat. A player's move times out on a bad connection, so the app sends it again, and the referee could see the same move twice. To stop that, every move carries a number saying where in the game it belongs, and the referee accepts only the next number in line. A repeat or a move out of order is dropped, which makes the move safe to send again.

The clock is handled the same way. It is run by the referee, never by the players, because a player's own clock could be wrong or, worse, dishonest. The one idea: one referee holds the board and the move list, checks every move in order, and uses a move number to ignore repeats.
:::

The server is the authority: it holds the position, validates every move, applies it in one order, and broadcasts the result, so a client that lies about the position is overruled. The move list is the durable record, and the position is derived from it, so a reconnect is a replay and a disputed game can be reviewed move by move. The failure that bites is the duplicate or out-of-order move: a client retries after a timeout and sends the same move twice, so each move carries a sequence number and the server accepts only the next one, which makes the write idempotent. The clock is advanced by the server, never the client, because the client's clock cannot be trusted.

## Check yourself

:::check[Why does each move carry a sequence number?]
A client retries after a timeout and sends the same move twice, or out of order. The server accepts only the next sequence number, which makes the move idempotent, and the position is a replay of the move list, so a disputed game can be reviewed.
:::
