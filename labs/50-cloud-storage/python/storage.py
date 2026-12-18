"""Lab 44: a durability and tier-cost model for cloud storage.

Durability comes from redundancy: keep more than one independent copy and the
chance they are all lost is the product of the individual chances, so the nines
add up. Tier cost comes from two prices, one to store a gigabyte for a year and
one to read it, plus a minimum storage duration. The cheapest tier is the one
whose two prices best match how often you actually read, which is a choice you
can compute rather than guess.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


def loss_probability(copies: int, per_copy_loss: float) -> float:
    """The chance every independent copy is lost over the period."""
    if copies < 1:
        raise ValueError('there must be at least one copy')
    if not 0.0 <= per_copy_loss <= 1.0:
        raise ValueError('per_copy_loss is a probability between 0 and 1')
    return per_copy_loss**copies


def durability_nines(copies: int, per_copy_loss: float) -> float:
    """Nines of durability for a number of independent copies.

    Nines is ``-log10(loss)``. For independent copies the loss multiplies, so the
    nines add: each extra copy of the same per-copy reliability adds its own
    nines to the total.
    """
    loss = loss_probability(copies, per_copy_loss)
    if loss == 0.0:
        return math.inf
    return -math.log10(loss)


@dataclass(frozen=True)
class Tier:
    """One storage tier: a storage price, a retrieval price, a minimum duration."""

    name: str
    storage_per_gb_year: float
    retrieval_per_gb: float
    min_duration_days: int = 0

    def annual_cost(self, gb: float, reads_per_year: float) -> float:
        """The cost of holding ``gb`` and reading it ``reads_per_year`` times."""
        if gb < 0 or reads_per_year < 0:
            raise ValueError('gb and reads cannot be negative')
        return self.storage_per_gb_year * gb + self.retrieval_per_gb * reads_per_year * gb

    def early_delete_cost(self, gb: float, days_stored: float) -> float:
        """The cost when data is deleted before the minimum storage duration.

        Storage is billed for the full minimum even if the data is deleted
        early, so a short stay in a cold tier can cost more than a long one.
        """
        billed_days = max(days_stored, self.min_duration_days)
        return self.storage_per_gb_year * gb * billed_days / 365.0


def cheapest_tier(tiers: list[Tier], gb: float, reads_per_year: float) -> Tier:
    """The tier with the lowest annual cost for the given access pattern."""
    if not tiers:
        raise ValueError('there must be at least one tier')
    return min(tiers, key=lambda t: t.annual_cost(gb, reads_per_year))
