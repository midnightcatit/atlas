"""Tests for lab 56: the master pipeline."""

from pipeline import (
    STAGES,
    bottleneck,
    cost_of,
    hides_at,
    path_budget,
    request_total,
    stage_order,
    throughput_per_sec,
)


def test_cost_of_a_known_stage():
    assert cost_of("bit") == 1
    assert cost_of("dram") == 100
    assert cost_of("consensus") == 100_000_000


def test_hides_at_a_known_stage():
    assert hides_at("syscall") == "the kernel"
    assert hides_at("replication") == "many machines"


def test_path_budget_sums_the_stages():
    assert path_budget(["bit", "gate", "register"]) == 3
    assert path_budget(["bit", "gate", "register", "instruction"]) == 5


def test_request_total_is_the_whole_line():
    assert request_total() == sum(cost for _, cost, _ in STAGES)


def test_the_bottleneck_is_the_slowest_stage():
    full = stage_order()
    assert bottleneck(full) == "consensus"
    assert throughput_per_sec(full) == 10.0


def test_stage_order_runs_bit_to_request():
    order = stage_order()
    assert order[0] == "bit"
    assert order[-1] == "consensus"
    assert len(order) == len(STAGES)
    # Every stage names what it hides.
    assert all(hides_at(name) for name in order)
