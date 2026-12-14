"""Lab 42: an availability calculator over zones, and a round-trip estimate.

Two things this module claims, that redundancy multiplies the nines and that
distance sets a floor on latency, are things you can compute and count. The
availability functions treat a zone's uptime as a probability and combine
independent zones; the correlated version adds a shared failure that can take
every zone at once, which is the assumption independence hides. The round-trip
function turns a distance into a floor set by the speed of light in fibre.
"""

from __future__ import annotations

# Light travels through fibre at roughly two thirds of its speed in a vacuum,
# about 200,000 km/s. A round trip covers the distance twice.
FIBRE_KM_PER_SECOND = 200_000.0
MINUTES_PER_YEAR = 365 * 24 * 60


def availability_independent(per_zone: float, zones: int) -> float:
    """Uptime when every zone fails on its own.

    A zone is down with probability ``1 - per_zone``. The system is down only
    when every zone is down, so the downtime probabilities multiply.
    """
    if zones < 1:
        raise ValueError('there must be at least one zone')
    if not 0.0 <= per_zone <= 1.0:
        raise ValueError('per_zone is a probability between 0 and 1')
    return 1.0 - (1.0 - per_zone) ** zones


def availability_correlated(per_zone: float, zones: int, shared_failure: float) -> float:
    """Uptime when a shared event can take every zone at once.

    ``shared_failure`` is the probability of an event, such as one power feed or
    one control plane, that downs all zones together. Absent that event, the
    zones fail independently, which is the same product as before.
    """
    if not 0.0 <= shared_failure <= 1.0:
        raise ValueError('shared_failure is a probability between 0 and 1')
    all_down = shared_failure + (1.0 - shared_failure) * (1.0 - per_zone) ** zones
    return 1.0 - all_down


def downtime_minutes_per_year(availability: float) -> float:
    """The expected downtime a year for an availability, in minutes."""
    return (1.0 - availability) * MINUTES_PER_YEAR


def round_trip_ms(distance_km: float, fibre_km_per_second: float = FIBRE_KM_PER_SECOND) -> float:
    """A floor on the round trip across a distance, in milliseconds.

    This is the speed of light in fibre and nothing else: no switches, no
    queueing, no processing. Real latency is above this, never below it.
    """
    if distance_km < 0:
        raise ValueError('distance cannot be negative')
    return 2.0 * distance_km / fibre_km_per_second * 1000.0
