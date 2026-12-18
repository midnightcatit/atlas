"""Lab 50: an RPO and RTO model for a failover strategy.

A recovery point objective is how much data you may lose, and a recovery time
objective is how long you may be down. This module turns a strategy, a backup cadence,
a replication lag, and a failover made of stages, into those two numbers. It also
computes the availability of components on one path and of redundant copies, and turns
an availability target into annual downtime, so "highly available" becomes a figure.
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import reduce

MINUTES_PER_YEAR = 365 * 24 * 60


@dataclass
class Strategy:
    name: str
    backup_interval_min: float
    detect_min: float
    failover_min: float
    redirect_min: float
    # None means no replica; 0 means a synchronous replica with no lag.
    replication_lag_min: float | None = None

    def rpo(self) -> float:
        """The age of the newest recoverable copy: the smaller of the backup age and the lag."""
        if self.replication_lag_min is None:
            return self.backup_interval_min
        return min(self.backup_interval_min, self.replication_lag_min)

    def rto(self) -> float:
        """The time from the failure to serving traffic again."""
        return self.detect_min + self.failover_min + self.redirect_min


def availability_series(availabilities: list[float]) -> float:
    """Components on the same path: all must work, so the probabilities multiply."""
    return reduce(lambda a, b: a * b, availabilities, 1.0)


def availability_parallel(availabilities: list[float]) -> float:
    """Redundant components: all must fail, so the failure probabilities multiply."""
    return 1.0 - reduce(lambda a, b: a * (1.0 - b), availabilities, 1.0)


def annual_downtime_minutes(availability: float) -> float:
    """Downtime in a year for an availability, in minutes."""
    return (1.0 - availability) * MINUTES_PER_YEAR
