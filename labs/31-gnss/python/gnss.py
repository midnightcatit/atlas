"""Lab 31: a trilateration solver from pseudo-ranges, in Python.

A satellite gives a distance. Four of them and four unknowns, the three coordinates and
the receiver clock bias, determine a fix. This lab builds the measurement from a known
position, then solves the small nonlinear system with Gauss-Newton: linearise around
the current guess, solve a four-by-four system for the correction, and repeat until the
correction is small. The clock bias falls out with the position.
"""

from __future__ import annotations

Sat = tuple[float, float, float]


def geometric(state: list[float], sat: Sat) -> float:
    """Distance from a state (x, y, z, bias) to a satellite, geometric only."""
    return ((state[0] - sat[0]) ** 2 + (state[1] - sat[1]) ** 2 + (state[2] - sat[2]) ** 2) ** 0.5


def solve4(a: list[list[float]], b: list[float]) -> list[float]:
    """Solve a four-by-four linear system by Gaussian elimination with partial pivoting."""
    a = [row[:] for row in a]
    b = b[:]
    for col in range(4):
        piv = max(range(col, 4), key=lambda r: abs(a[r][col]))
        a[col], a[piv] = a[piv], a[col]
        b[col], b[piv] = b[piv], b[col]
        d = a[col][col]
        for r in range(col + 1, 4):
            f = a[r][col] / d
            for c in range(col, 4):
                a[r][c] -= f * a[col][c]
            b[r] -= f * b[col]
    x = [0.0, 0.0, 0.0, 0.0]
    for i in range(3, -1, -1):
        s = b[i] - sum(a[i][j] * x[j] for j in range(i + 1, 4))
        x[i] = s / a[i][i]
    return x


def solve(measured: list[float], sats: list[Sat], initial: list[float] | None = None) -> list[float]:
    """Solve for the fix (x, y, z, clock bias in metres). Needs at least four satellites."""
    if len(sats) < 4:
        raise ValueError('need at least four satellites')
    if len(measured) != len(sats):
        raise ValueError('one measurement per satellite')
    x = list(initial) if initial is not None else [0.0, 0.0, 0.0, 0.0]
    for _ in range(50):
        jtj = [[0.0] * 4 for _ in range(4)]
        jte = [0.0] * 4
        for i, s in enumerate(sats):
            d = geometric(x, s)
            row = [(x[0] - s[0]) / d, (x[1] - s[1]) / d, (x[2] - s[2]) / d, 1.0]
            e = measured[i] - (d + x[3])
            for a in range(4):
                for b in range(4):
                    jtj[a][b] += row[a] * row[b]
                jte[a] += row[a] * e
        dx = solve4(jtj, jte)
        for a in range(4):
            x[a] += dx[a]
        if sum(v * v for v in dx) ** 0.5 < 1e-9:
            break
    return x


def pseudoranges(state: list[float], sats: list[Sat]) -> list[float]:
    """Build a noiseless pseudo-range set for a true state and satellite positions."""
    return [geometric(state, s) + state[3] for s in sats]
