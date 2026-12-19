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

:::hurry[In a hurry]
A multiplayer game server is the authority for the shared world. It runs one fixed-tick loop, applies player inputs in tick order, and broadcasts a snapshot of the state, so every client sees the same truth. The network delay is the whole problem, and the design bends around it. A client cannot wait for the server, so it predicts its own movement, renders a little ahead, and corrects when a snapshot disagrees; that is what makes the game feel responsive without ever trusting the client. The failure that bites is the slow player. Inputs that arrive late mean that player sees the world behind everyone else, so their shots miss. So the server keeps a short history of past ticks and rewinds to the shooter's view when it resolves a hit, which is lag compensation. It also sends each client only the state that client needs, not the whole world. A connection that drops is a disconnect with a grace period, and the match carries on for the rest. The tick rate sets the latency budget, so the loop and the broadcast are the design, and the server's word is the only one that counts.
:::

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

:::beginner[Like I'm new]
Picture a referee in a fast game, and every player watching through a phone that lags a little. The referee sees the true game; each player sees a version that is a moment behind. If the players just waited for the referee, nothing would feel responsive, so each one guesses where things are heading and updates when the referee's picture arrives and disagrees.

That is the shape of a game server. The referee runs the game forward at a steady tick, reads what each player did, and applies the actions in order. It never asks a player what happened, because a cheater would lie and a slow player would be wrong; the server decides. At each tick it sends the current picture to the players, so they share one version of the world.

The hard part is the player whose actions arrive late. On their screen the world has already moved on, so their shot at what they saw can miss the server's picture. To be fair, the referee keeps a short record of the last few ticks, and when a shot lands it rewinds to where things stood when that player fired and judges the hit there. That is lag compensation, and it is why a slow connection can still hit.

Two touches keep it clean. Each player is sent only the part of the world they can see, so a big match does not flood every phone with everything. And when someone drops, the match pauses them briefly and carries on for the rest rather than ending. The one idea: one authority ticks the world, players predict to hide the delay, and the server rewinds a little to judge fair hits.
:::

The server runs a fixed-tick authoritative loop, applies inputs in tick order, and broadcasts snapshots, so all players share one truth. Clients predict their own movement to hide latency and correct against the server's snapshot when it disagrees, which is what makes the game feel responsive without trusting the client. The failure that bites is the laggy player: a client whose inputs arrive late sees the world behind and its shots miss, so the server keeps a short history of past states and rewinds to the shooter's view when resolving a hit, and sends only the state each client needs. A dropped connection is a disconnect with a grace period, and the match continues for the others.

## Check yourself

:::check[Why does the server rewind to the shooter's view to resolve a hit?]
A laggy client's inputs arrive late and it sees the world behind, so its shots would miss. The server keeps a short history of past states and resolves the hit against the shooter's view, while the fixed-tick loop stays authoritative.
:::
