---
title: Design a matching service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Tinder Engineering, "Geosharding", 2019
  - Uber Engineering, "H3", 2018
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 2, 2022
---

A matching service recommends nearby candidates and records swipes at scale. It is a proximity search over people, with two twists: the candidate pool is not static, and every swipe is a write that must be recorded and used to exclude the person next time. The design is a spatial index over profiles, a recommendation step, and a fast store for the swipe history.

:::plain[In plain terms]
A dating app shows you people near you, you swipe yes or no, and a yes that is matched by the other person's yes makes a match. The system has to find nearby people, hide the ones you already swiped, and record every swipe without slowing down. Matches appear when both sides said yes.
:::

## Requirements

- Show a stack of nearby candidate profiles, filtered by preference.
- Record a swipe and never show that person again.
- Detect a mutual like and create a match.
- Keep the pool fresh as preferences and locations change.
- Handle a dense city and a popular profile.

Below the line: ranking, boosting, and moderation. Swipes are a high-volume write; the candidate read must be fast. A swipe recorded twice is harmless if it is idempotent, so the store is keyed by the pair.

## Core entities

- **Profile:** a user with preferences, a location, and attributes.
- **Candidate:** a profile offered to a user, excluded once swiped.
- **Swipe:** `(user, target, direction)`, the record of a decision.
- **Match:** a pair where both directions are likes.

## API

```http
GET  /v1/candidates?limit=20
POST /v1/swipes  { "target": "u_9", "direction": "like" }
```

```http
HTTP/1.1 201 Created
{ "matched": true, "match_id": "m_3" }
```

The candidate read returns a stack. The swipe write records the decision and reports a match when the target had already liked the user.

## High-level design

1. The candidate query finds nearby profiles in the user's spatial cells.
2. It filters out anyone the user already swiped, using the swipe store.
3. It ranks the remainder and returns a stack.
4. A swipe is written to the swipe store, keyed by the pair so a retry is idempotent.
5. A swipe carries a request id, and only the latest swipe per pair counts, so a delayed retry of an earlier like cannot undo a later pass; a match is created only when the latest swipe is a like and the reverse is a like.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The candidate read is a spatial query with an exclusion set, and the exclusion set is the hard part: a user who has swiped thousands of people needs those ids filtered, so recent swipes are cached per user and the full set lives in a store keyed by the pair. The swipe write is idempotent by `(user, target)`, so a double tap writes once. A match is created in the same write that records the second like, guarded by a [[distributed lock]] on the pair, and the reverse check reads the primary, not a lagging replica, so a just-written like is seen. The failure that bites is a hot profile, so the popular user is cached.

## Check yourself

:::check[Why does the reverse-like check read the primary and not a replica?]
A match is created in the same write that records the second like, and a lagging replica could miss the just-written like. Reading the primary makes the reverse check see it, guarded by a lock on the pair, and a double tap writes once by the user and target.
:::
