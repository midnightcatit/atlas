"""Lab 01: boolean algebra and combinational logic, in Python.

A truth table is the complete specification of a combinational circuit. This
module turns one into gates (a sum of products), into a lookup table wired to a
mux, and into a minimised sum of products via Quine-McCluskey.
"""

from __future__ import annotations

VARIABLES = "ABCD"


def covers(value: int, dc: int, row: int) -> bool:
    """True when the cube (value, dc) covers the row."""
    return (row & ~dc) == value


def evaluate(terms: list[tuple[int, int]], row: int) -> bool:
    """Evaluate a sum of products at a row."""
    return any(covers(value, dc, row) for (value, dc) in terms)


def decoder(addr: int, n: int) -> int:
    """A one-hot decoder: address `addr` selects line `addr` of 2**n."""
    return 1 << (addr & ((1 << n) - 1))


def mux(sel: int, inputs: list[bool]) -> bool:
    """A 2**n to 1 multiplexer: forwards the input the select lines address."""
    return bool(inputs[sel])


def lut(table: int, input: int) -> bool:
    """A lookup table is a mux over its own contents: bit `input` of `table`."""
    return bool((table >> input) & 1)


def minterms_of(table: int, n: int) -> list[int]:
    """The true rows of a truth table, as minterms."""
    return [r for r in range(1 << n) if (table >> r) & 1]


def prime_implicants(minterms: list[int], dont_cares: list[int]) -> list[tuple[int, int]]:
    """Quine-McCluskey prime implicants for the given minterms and don't-cares."""
    current = {(m, 0) for m in list(minterms) + list(dont_cares)}
    primes: set[tuple[int, int]] = set()

    while current:
        next_set: set[tuple[int, int]] = set()
        combined: set[tuple[int, int]] = set()
        items = sorted(current)
        for i in range(len(items)):
            for j in range(i + 1, len(items)):
                a, b = items[i], items[j]
                if a[1] != b[1]:
                    continue
                diff = a[0] ^ b[0]
                if diff == 0 or (diff & (diff - 1)) != 0 or (diff & a[1]):
                    continue
                next_set.add((a[0] & ~diff, a[1] | diff))
                combined.add(a)
                combined.add(b)
        for imp in items:
            if imp not in combined:
                primes.add(imp)
        current = next_set

    return sorted(primes)


def minimize(minterms: list[int], n: int, dont_cares: list[int] | None = None) -> list[tuple[int, int]]:
    """A minimised sum of products: prime implicants that cover every true row."""
    wanted = sorted(set(minterms))
    primes = prime_implicants(wanted, list(dont_cares or []))
    rows = [
        (p, [m for m in wanted if covers(p[0], p[1], m)]) for p in primes
    ]
    rows = [(p, c) for (p, c) in rows if c]

    chosen: list[tuple[int, int]] = []
    uncovered = set(wanted)

    # Essential prime implicants: a row this implicant is the only one to cover.
    for (p, c) in rows:
        if any(sum(1 for (_, rc) in rows if m in rc) == 1 for m in c):
            chosen.append(p)
            uncovered -= set(c)

    # Greedy cover of whatever is left.
    remaining = [i for i, (p, _) in enumerate(rows) if p not in chosen]
    while uncovered:
        best = None
        best_gain = 0
        for i in remaining:
            gain = sum(1 for m in rows[i][1] if m in uncovered)
            if gain > best_gain:
                best_gain = gain
                best = i
        if best is None:
            break
        chosen.append(rows[best][0])
        uncovered -= set(rows[best][1])
        remaining = [j for j in remaining if j != best]

    del n  # width is implied by the minterms; kept in the signature for symmetry
    return chosen


def term_string(value: int, dc: int, n: int) -> str:
    """A product term as literals, e.g. A'B."""
    parts = []
    for i in range(n):
        bit = 1 << (n - 1 - i)
        if dc & bit:
            continue
        parts.append(VARIABLES[i] if value & bit else VARIABLES[i] + "'")
    return "".join(parts) or "1"


def expression(terms: list[tuple[int, int]], n: int) -> str:
    """A minimised sum of products as a string."""
    return " + ".join(term_string(v, dc, n) for (v, dc) in terms) or "0"
