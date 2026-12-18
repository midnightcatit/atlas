"""Pin the timing of the pipeline and the miss count of the predictor, so a
change in the hazard logic or the counter shows up as a changed number."""

from pipeline import (
    cpi_with_branches,
    dependency_chain,
    independent,
    one_bit_misses,
    simulate,
    two_bit_misses,
)


def test_independent_instructions_cost_no_stalls():
    t = simulate(independent(), forwarding=False)
    assert t['cycles'] == 9, 'five instructions, no hazards: five plus four'
    assert t['retired'] == 5
    assert t['stalls'] == 0
    assert abs(t['cpi'] - 1.8) < 1e-9


def test_load_use_stalls_once_with_forwarding():
    t = simulate(dependency_chain(), forwarding=True)
    assert t['stalls'] == 1, 'only the load-use hazard survives forwarding'
    assert t['cycles'] == 10
    assert abs(t['cpi'] - 2.0) < 1e-9


def test_forwarding_beats_no_forwarding():
    fwd = simulate(dependency_chain(), forwarding=True)
    none = simulate(dependency_chain(), forwarding=False)
    assert none['stalls'] == 8, 'each dependent pair waits for write-back'
    assert none['cycles'] == 17
    assert fwd['cycles'] < none['cycles']
    assert fwd['cpi'] < none['cpi']


def test_two_bit_beats_one_bit_on_a_loop_pattern():
    # Taken, taken, taken, not taken, repeated: a loop-closing branch.
    outcomes = [i % 4 != 3 for i in range(32)]
    assert two_bit_misses(outcomes) == 9, 'two-bit hysteresis'
    assert one_bit_misses(outcomes) == 16, 'one-bit flips every time'
    assert two_bit_misses(outcomes) < one_bit_misses(outcomes)


def test_a_perfect_predictor_costs_no_cycles():
    base = simulate(independent(), forwarding=True)
    perfect = cpi_with_branches(base, 0)
    assert abs(perfect - base['cpi']) < 1e-9
    outcomes = [i % 4 != 3 for i in range(32)]
    real = cpi_with_branches(base, two_bit_misses(outcomes))
    assert real > perfect, 'a real predictor costs more than a perfect one'
