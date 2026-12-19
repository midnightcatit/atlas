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

:::hurry[In a hurry]
A matching service shows you nearby people, you swipe, and a mutual yes makes a match. Three parts carry the load: find nearby candidates, record every swipe, and catch the mutual like. Candidates come from a spatial query over the user's location cells, so the system never scans the whole world, and a filter drops anyone already swiped by reading a swipe store keyed by the pair of users. The pool changes as people move, so locations are refreshed and the index follows. Ranking orders what remains, though ranking quality sits below the line. The swipe is the write side: it is high volume and must not be lost, so it is keyed by user and target, which lets a retry write once. Each swipe carries a request id, and only the latest swipe per pair counts, so a delayed retry of an older like cannot undo a later pass. A match is created in the same write that records the second like, guarded by a [[distributed lock]] on the pair, and the reverse check reads the primary, not a lagging replica, so a just-written like is seen. The failure that bites is the hot profile: one popular user is asked for by many at once, so that candidate set is cached. Keep the swipe store fast and the reverse read on the primary, and the design holds in a dense city.
:::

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

:::beginner[Like I'm new]
Forget the app for a moment and picture a busy bar where people are looking for someone to talk to. You want to be shown the people standing near you, one at a time, and you want to skip the ones you already spoke to. That is the whole problem: find people who are close, do not offer the same person twice, and notice when two people both said yes.

So there are two small jobs and one bigger one. Finding people close by is a search over location. The world is cut into small squares, and your profile sits in the square your phone is in, so the system looks at your square and the ones beside it instead of everyone everywhere. Skipping people you already decided on is a memory: every swipe you make is written down, keyed by the pair of you and the person swiped, so the next search can cross anyone off that list. Because the key is the pair, a tap sent twice still counts once.

The bigger job is the match. When you swipe yes, the system checks whether the other person already swiped yes on you. If they did, that is a match. The catch is timing: swipes can arrive late or out of order, so each one carries a request id and only your latest swipe on a pair counts, which stops a slow retry of an old yes from undoing a newer no.

Two touches keep it steady. A very popular person is asked for constantly, so their candidate result is kept ready instead of rebuilt for each viewer. And the check for the other person's yes reads the freshest copy of the record, so a yes written a second ago is never missed because a copy had not caught up. The one idea: find close, remember swipes by the pair, and confirm a mutual yes on the latest swipe.
:::

The candidate read is a spatial query with an exclusion set, and the exclusion set is the hard part: a user who has swiped thousands of people needs those ids filtered, so recent swipes are cached per user and the full set lives in a store keyed by the pair. The swipe write is idempotent by `(user, target)`, so a double tap writes once. A match is created in the same write that records the second like, guarded by a [[distributed lock]] on the pair, and the reverse check reads the primary, not a lagging replica, so a just-written like is seen. The failure that bites is a hot profile, so the popular user is cached.

## Check yourself

:::check[Why does the reverse-like check read the primary and not a replica?]
A match is created in the same write that records the second like, and a lagging replica could miss the just-written like. Reading the primary makes the reverse check see it, guarded by a lock on the pair, and a double tap writes once by the user and target.
:::
