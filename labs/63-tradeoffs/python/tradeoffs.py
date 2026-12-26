"""Lab 53: the trade-offs. A CAP choice simulator and the small models behind it."""

from __future__ import annotations

PROPERTIES = ("C", "A", "P")
FULL_NAMES = {"C": "consistency", "A": "availability", "P": "partition tolerance"}
MINUTES_PER_YEAR = 365 * 24 * 60


def cap_choice(keep: str) -> str:
    """The property you must give up when you keep the other two. 'CA' -> 'P'."""
    kept = sorted(set(keep.strip().upper()))
    if kept not in (["A", "C"], ["A", "P"], ["C", "P"]):
        raise ValueError("keep exactly two of C, A, P")
    lost = set(PROPERTIES) - set(kept)
    return lost.pop()


def pacelc(partition_choice: str, normal_choice: str) -> str:
    """Combine the two choices into a PACELC label, e.g. 'PA' and 'EL' -> 'PA/EL'."""
    p = partition_choice.strip().upper()
    e = normal_choice.strip().upper()
    if p not in ("PA", "PC"):
        raise ValueError("partition choice must be PA or PC")
    if e not in ("EL", "EC"):
        raise ValueError("normal choice must be EL or EC")
    return f"{p}/{e}"


def downtime_minutes(nines: float) -> float:
    """Minutes a year down implied by an availability of `nines` nines."""
    return MINUTES_PER_YEAR * (10.0**-nines)


def expected_lost_writes(nines: float, writes: float) -> float:
    """Expected writes lost in a year at a durability of `nines` nines."""
    return writes * (10.0**-nines)


def write_latency_ms(base_ms: float, rtt_ms: float, strong: bool) -> float:
    """Write latency. Strong consistency waits one round trip to replicate; eventual does not."""
    return base_ms + (rtt_ms if strong else 0.0)
