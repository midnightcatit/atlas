"""Lab 02: sequential logic, in Python.

Feedback is memory, and the clock says when that memory updates. Each cell is
built from the one below it and driven explicitly.
"""

from __future__ import annotations


class SrLatch:
    """A set-reset latch: two cross-coupled gates with a hold state."""

    def __init__(self) -> None:
        self.q = False

    def drive(self, set_: bool, reset: bool) -> None:
        """Set, reset, or hold. Driving both at once is forbidden and ignored."""
        if set_ and not reset:
            self.q = True
        elif reset and not set_:
            self.q = False
        # (False, False) holds; (True, True) is forbidden.


class DLatch:
    """A level-sensitive D latch: transparent while enabled, holding otherwise."""

    def __init__(self) -> None:
        self.q = False

    def tick(self, enable: bool, d: bool) -> bool:
        if enable:
            self.q = bool(d)
        return self.q


class Dff:
    """An edge-triggered D flip-flop: samples `d` only on a rising clock edge."""

    def __init__(self) -> None:
        self.q = False
        self._prev = False

    def tick(self, clk: bool, d: bool) -> bool:
        if not self._prev and clk:
            self.q = bool(d)
        self._prev = bool(clk)
        return self.q


class Register8:
    """Eight edge-triggered flip-flops sharing a clock: a byte register."""

    def __init__(self) -> None:
        self._flops = [Dff() for _ in range(8)]

    def value(self) -> int:
        return sum((1 << i) for i, f in enumerate(self._flops) if f.q)

    def tick(self, clk: bool, value: int) -> int:
        for i, f in enumerate(self._flops):
            f.tick(clk, bool((value >> i) & 1))
        return self.value()


class Synchronizer:
    """A chain of flip-flops that carries an outside signal into the local clock."""

    def __init__(self, depth: int = 2) -> None:
        self.stages = [False] * max(1, depth)

    def push(self, input_: bool) -> bool:
        for i in range(len(self.stages) - 1, 0, -1):
            self.stages[i] = self.stages[i - 1]
        self.stages[0] = bool(input_)
        return self.settled()

    def settled(self) -> bool:
        return self.stages[-1]


class SeqDetector:
    """A detector for the input sequence 101; the output is high on the third bit."""

    TRANSITIONS = {
        ("S0", True): ("S1", False),
        ("S0", False): ("S0", False),
        ("S1", True): ("S1", False),
        ("S1", False): ("S2", False),
        ("S2", True): ("S3", True),
        ("S2", False): ("S0", False),
        ("S3", True): ("S1", False),
        ("S3", False): ("S2", False),
    }

    def __init__(self) -> None:
        self.state = "S0"

    def step(self, input_: bool) -> bool:
        self.state, out = self.TRANSITIONS[(self.state, bool(input_))]
        return out
