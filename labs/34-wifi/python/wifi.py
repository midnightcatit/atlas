"""Lab 28: a CSMA/CA backoff simulator, in Python.

WiFi avoids collisions instead of detecting them, by having every station wait a random
number of idle slots before it transmits. This lab runs that contention: stations pick
a backoff in a window, the smallest slot wins, and if two or more pick it they collide
and everyone doubles the window. The result is a collision rate you can watch rise with
the number of stations.
"""

from __future__ import annotations

import random
from dataclasses import dataclass


@dataclass
class Round:
    slots: list[int]
    collisions: int


@dataclass
class Stats:
    rounds: int
    collisions: int

    def collision_rate(self) -> float:
        return self.collisions / self.rounds if self.rounds else 0.0


def contend(stations: int, window: int, rng: random.Random) -> Round:
    """One round: the smallest backoff wins unless more than one station picked it."""
    assert stations >= 1, 'at least one station'
    assert window >= 1, 'the window must have at least one slot'
    slots = [rng.randrange(window) for _ in range(stations)]
    smallest = min(slots)
    count = slots.count(smallest)
    return Round(slots=slots, collisions=count if count > 1 else 0)


def simulate(stations: int, base_window: int, max_window: int, frames: int, seed: int) -> Stats:
    """Simulate frames, doubling the window on a collision and resetting on a win."""
    rng = random.Random(seed)
    rounds = 0
    collisions = 0
    for _ in range(frames):
        window = base_window
        while True:
            rounds += 1
            r = contend(stations, window, rng)
            if r.collisions > 0:
                collisions += 1
                window = min(window * 2, max_window)
            else:
                break
    return Stats(rounds=rounds, collisions=collisions)
