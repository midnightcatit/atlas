"""Lab 09: a tiny round-robin scheduler and a syscall-cost model, in Python.

The scheduler runs one core and a fixed time quantum. Each ready task takes the
quantum in turn, works for at most its remaining time, and either finishes or goes
back to the end of the line. The cost model charges a crossing for each system call
and a switch for each call that blocks, so the difference between a loop that stays
in user space and one that calls out is a number, not a claim.
"""

from __future__ import annotations

from dataclasses import dataclass, field

READY = 'ready'
BLOCKED = 'blocked'
DONE = 'done'


@dataclass
class Task:
    """One runnable unit: an id, how much work it has left, and its state."""

    id: int
    remaining: int
    state: str

    @classmethod
    def create(cls, id: int, remaining: int) -> 'Task':
        return cls(id=id, remaining=remaining, state=DONE if remaining == 0 else READY)


class Scheduler:
    """A round-robin scheduler over one core."""

    def __init__(self, quantum: int, work: list[int]) -> None:
        assert quantum >= 1, 'a quantum of zero would never finish'
        self.quantum = quantum
        self.clock = 0
        self.tasks = [Task.create(i, w) for i, w in enumerate(work)]
        self.cursor = 0

    def _next_ready(self) -> int | None:
        """The next ready task at or after the cursor, or None when nothing runs."""
        n = len(self.tasks)
        if n == 0:
            return None
        for off in range(n):
            i = (self.cursor + off) % n
            if self.tasks[i].state == READY:
                return i
        return None

    def step(self) -> tuple[int, int] | None:
        """Run one slice and return (task id, work done), or None when idle."""
        i = self._next_ready()
        if i is None:
            return None
        task = self.tasks[i]
        ran = min(task.remaining, self.quantum)
        task.remaining -= ran
        if task.remaining == 0:
            task.state = DONE
        # The slice is spent whether the task used it all or not.
        self.clock += self.quantum
        self.cursor = (i + 1) % len(self.tasks)
        return task.id, ran

    def run(self) -> list[tuple[int, int]]:
        """Run until no ready task remains, recording every slice in order."""
        out: list[tuple[int, int]] = []
        while True:
            sl = self.step()
            if sl is None:
                return out
            out.append(sl)

    def block(self, id: int) -> None:
        """Mark a task blocked, as a blocking syscall would."""
        for t in self.tasks:
            if t.id == id and t.state == READY:
                t.state = BLOCKED

    def unblock(self, id: int) -> None:
        """Mark a blocked task ready again, as a completed syscall would."""
        for t in self.tasks:
            if t.id == id and t.state == BLOCKED:
                t.state = READY

    def finished(self) -> bool:
        return all(t.state == DONE for t in self.tasks)

    def ticks(self) -> int:
        return self.clock


@dataclass(frozen=True)
class Costs:
    """The cost of crossing the kernel boundary, in cycles."""

    entry: int
    exit: int
    switch: int

    def crossing(self) -> int:
        """A syscall that returns to the same thread pays the entry and the exit."""
        return self.entry + self.exit

    def nonblocking(self, calls: int) -> int:
        return calls * self.crossing()

    def blocking(self, calls: int) -> int:
        """A blocking syscall also pays the switch on top."""
        return calls * (self.crossing() + self.switch)


def user_only(iterations: int, work_per_iteration: int) -> int:
    """Cycles for a loop that never crosses into the kernel."""
    return iterations * work_per_iteration


def with_calls(
    iterations: int, work_per_iteration: int, calls: int, blocks: int, costs: Costs
) -> int:
    """Cycles for the same loop with ``calls`` syscalls, ``blocks`` of which block."""
    assert blocks <= calls, 'there cannot be more blocking calls than calls'
    return (
        user_only(iterations, work_per_iteration)
        + costs.nonblocking(calls - blocks)
        + costs.blocking(blocks)
    )


def slowdown(
    iterations: int, work_per_iteration: int, calls: int, blocks: int, costs: Costs
) -> float:
    """How many times slower the crossing loop is than the pure user loop."""
    base = user_only(iterations, work_per_iteration)
    return 0.0 if base == 0 else with_calls(iterations, work_per_iteration, calls, blocks, costs) / base
