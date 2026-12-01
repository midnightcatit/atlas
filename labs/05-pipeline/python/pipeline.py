"""Lab 05: a five-stage pipeline and a two-bit branch predictor, in Python.

The pipeline is the classic IF, ID, EX, MEM, WB, one instruction issued per
cycle, with a choice of operand forwarding. It runs a small list of instructions
and reports cycles, stalls, and CPI, so a data hazard shows up as cycles. The
predictor is the two-bit saturating counter, checked against a known pattern next
to the one-bit version.
"""

from __future__ import annotations

from collections import deque


class Insn:
    """One instruction, described only by what matters for timing."""

    def __init__(self, name, dest, srcs, is_load=False):
        self.name = name
        self.dest = dest            # register written, or None
        self.srcs = tuple(srcs)     # registers read
        self.is_load = is_load

    def reads(self, reg):
        return reg in self.srcs


def alu(name, dest, a, b):
    return Insn(name, dest, (a, b))


def load(name, dest, base):
    return Insn(name, dest, (base,), is_load=True)


def store(name, src, base):
    return Insn(name, None, (src, base))


def _writes_to(producer, consumer):
    return producer.dest is not None and consumer.reads(producer.dest)


def _hazard(consumer, ex, mem, forwarding):
    """Whether the consumer in ID must wait for a producer now in EX or MEM.

    With forwarding, an arithmetic result routes from EX straight to the
    consumer, so it never stalls; a load result is only ready after MEM, so a
    consumer one cycle behind a load still stalls. Without forwarding, the
    consumer waits until the producer reaches write-back.
    """
    if ex is not None and _writes_to(ex, consumer):
        if forwarding:
            if ex.is_load:
                return True
        else:
            return True
    if mem is not None and _writes_to(mem, consumer) and not forwarding:
        return True
    return False


def simulate(program, forwarding=True):
    """Run a program through the five-stage pipeline and report the timing.

    Stages are IF, ID, EX, MEM, WB. A stall freezes the front and pushes a bubble
    into EX. Returns a dict with cycles, retired, stalls, and cpi.
    """
    # stage[0] = IF ... stage[4] = WB. Prime IF with the first instruction so
    # cycle one already has work and totals come out as instructions plus four.
    stage = [None] * 5
    queue = deque(program)
    stage[0] = queue.popleft() if queue else None

    cycles = retired = stalls = 0
    while queue or any(s is not None for s in stage):
        cycles += 1
        consumer = stage[1]
        stalled = consumer is not None and _hazard(consumer, stage[2], stage[3], forwarding)

        if stage[4] is not None:
            retired += 1

        stage[4] = stage[3]
        stage[3] = stage[2]
        if stalled:
            stalls += 1
            stage[2] = None
        else:
            stage[2] = stage[1]
            stage[1] = stage[0]
            stage[0] = queue.popleft() if queue else None

    return {
        'cycles': cycles,
        'retired': retired,
        'stalls': stalls,
        'cpi': cycles / retired,
    }


def dependency_chain():
    """A chain where each instruction reads what the one before wrote, from a load."""
    return [
        load('lw', 1, 2),
        alu('add', 3, 1, 4),
        alu('sub', 5, 3, 6),
        alu('and', 7, 5, 6),
        alu('or', 8, 7, 6),
    ]


def independent():
    """Five independent instructions: no data hazards, so no stalls."""
    return [
        alu('add', 0, 10, 11),
        alu('sub', 1, 12, 13),
        alu('and', 2, 14, 15),
        alu('or', 3, 16, 17),
        alu('xor', 4, 18, 19),
    ]


def two_bit_misses(outcomes):
    """Mispredictions a two-bit saturating counter makes on the outcomes.

    Starts weakly not taken (state 1) and steps one per outcome, saturating.
    """
    state = 1
    misses = 0
    for taken in outcomes:
        predicted = state >= 2
        if predicted != taken:
            misses += 1
        state = min(3, state + 1) if taken else max(0, state - 1)
    return misses


def one_bit_misses(outcomes):
    """Mispredictions a one-bit last-outcome predictor makes, for comparison."""
    last = False
    misses = 0
    for taken in outcomes:
        if last != taken:
            misses += 1
        last = taken
    return misses


def cpi_with_branches(base, misses, penalty=2):
    """Fold a branch penalty into CPI: each misprediction costs `penalty` cycles.

    A model, not a chip: the real penalty is the fetch-to-execute distance.
    """
    return (base['cycles'] + misses * penalty) / base['retired']
