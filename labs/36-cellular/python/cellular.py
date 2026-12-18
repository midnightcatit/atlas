"""Lab 30: a cellular handover and round trip model, in Python.

A cellular round trip is mostly machinery, not distance. This lab builds the budget
term by term: propagation from the speed of light, then the device, the scheduler, the
radio processing, the transport, and the core. It also models the gap a session
survives when the phone moves to another base station.
"""

from __future__ import annotations

from dataclasses import dataclass

LIGHT_US_PER_KM = 3.3356


def propagation_us(distance_km: float) -> float:
    """A one-way propagation delay in microseconds for a distance in kilometres."""
    return distance_km * LIGHT_US_PER_KM


@dataclass(frozen=True)
class Budget:
    device_us: float
    scheduling_us: float
    radio_us: float
    transport_us: float
    core_us: float


def lte_budget() -> Budget:
    """An LTE-like budget with a one millisecond scheduling period."""
    return Budget(device_us=1_500.0, scheduling_us=2_000.0, radio_us=8_000.0,
                  transport_us=5_000.0, core_us=6_000.0)


def nr_budget() -> Budget:
    """A 5G-like budget with a shorter scheduling period."""
    return Budget(device_us=1_000.0, scheduling_us=500.0, radio_us=4_000.0,
                  transport_us=2_500.0, core_us=3_000.0)


def round_trip_us(budget: Budget, distance_km: float) -> float:
    """The round trip an application sees: propagation both ways plus every term."""
    return (2.0 * propagation_us(distance_km) + budget.device_us + budget.scheduling_us
            + budget.radio_us + budget.transport_us + budget.core_us)


@dataclass(frozen=True)
class Handover:
    measure_us: int
    signalling_us: int
    reconfig_us: int
    rach_us: int


def interruption_us(handover: Handover) -> int:
    """How long the phone is off the air during a handover."""
    return (handover.measure_us + handover.signalling_us + handover.reconfig_us
            + handover.rach_us)
