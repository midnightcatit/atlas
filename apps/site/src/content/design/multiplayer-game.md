---
title: Design a multiplayer game server
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Valve, "Source Multiplayer Networking", 2020
  - Gabriel Gambetta, "Fast-Paced Multiplayer", 2018
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Glenn Fiedler, "Networked Physics", 2014
---

A multiplayer game server runs authoritative real-time game state for many players. The server ticks the world at a fixed rate, applies player inputs, and sends state to clients, which render slightly behind and predict their own movement. The design is an authoritative loop, a state broadcast, and a lag compensation scheme, because the network delay is the game.

:::plain[In plain terms]
Players in a shared game see the world a little differently because of network delay. The server is the authority: it runs the game at a fixed tick, applies what players do, and sends the result. Each client predicts its own moves so it feels responsive, then corrects when the server disagrees.
:::

## Requirements

- Run the game world at a fixed tick rate, authoritative on the server.
- Accept player inputs and apply them in order.
- Broadcast state to all players in a match.
- Keep each client's view close to the server's truth.
- Handle a player whose connection lags or drops.

Below the line: matchmaking, chat, and anti-cheat. The tick rate sets the latency budget, so the design is a loop with a broadcast. The server decides; a client's word about the world is not trusted.

## Core entities

- **Match:** one game session with its players and world state.
- **Tick:** one step of the simulation, the unit of time.
- **Input:** a player's action for a tick.
- **Snapshot:** the world state at a tick, sent to clients.

## API

```text
WS /v1/matches/{id}
<- { "tick": 9182, "input": { "move": [1, 0] } }
-> { "snapshot": { "tick": 9182, "entities": [ ... ] } }
```

The client sends an input for a tick; the server applies it and broadcasts a snapshot. The client predicts ahead and reconciles when a snapshot arrives.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The server runs a fixed-tick authoritative loop, applies inputs in tick order, and broadcasts snapshots, so all players share one truth. Clients predict their own movement to hide latency and correct against the server's snapshot when it disagrees, which is what makes the game feel responsive without trusting the client. The failure that bites is the laggy player: a client whose inputs arrive late sees the world behind and its shots miss, so the server keeps a short history of past states and rewinds to the shooter's view when resolving a hit, and sends only the state each client needs. A dropped connection is a disconnect with a grace period, and the match continues for the others.

## Check yourself

:::check[Why does the server rewind to the shooter's view to resolve a hit?]
A laggy client's inputs arrive late and it sees the world behind, so its shots would miss. The server keeps a short history of past states and resolves the hit against the shooter's view, while the fixed-tick loop stays authoritative.
:::
