"""Tests for lab 54: the abstraction stack."""

from abstraction import (
    LAYERS,
    cost_of,
    dominant_leak,
    hides_at,
    is_ordered,
    path_cost,
    ratio,
)


def test_cost_of_a_known_layer():
    assert cost_of("gates") == 1
    assert cost_of("operating system") == 300
    assert cost_of("distributed system") == 2_000_000


def test_hides_at_a_known_layer():
    assert hides_at("network stack") == "the wire"
    assert hides_at("operating system") == "the hardware"


def test_path_cost_sums_the_crossings():
    assert path_cost(["gates", "instruction set"]) == 4
    assert path_cost(["instruction set", "library and runtime"]) == 1_003
    assert path_cost(["instruction set", "service and API"]) == 500_003


def test_the_biggest_leak_is_the_top_layer():
    path = ["instruction set", "caches and memory", "operating system", "network stack", "service and API"]
    assert dominant_leak(path) == "service and API"


def test_layers_get_more_expensive_higher_up():
    assert is_ordered()


def test_ratio_spans_orders_of_magnitude():
    assert ratio("service and API", "instruction set") > 100_000
    # Every layer carries a name, a cost, and what it hides.
    assert all(len(row) == 3 for row in LAYERS)
