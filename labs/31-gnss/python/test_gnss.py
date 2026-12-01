"""Pin a noiseless fix to the true position, a biased clock to the right offset, a
noisy fix to a tolerance, and the four-satellite minimum."""

from gnss import pseudoranges, solve

SAT_COORDS = [
    (20_200_000.0, 0.0, 0.0),
    (0.0, 20_200_000.0, 0.0),
    (0.0, 0.0, 20_200_000.0),
    (-20_200_000.0, 0.0, 0.0),
    (0.0, -20_200_000.0, 0.0),
]
TRUTH = [6_378_000.0, 1_200_000.0, 400_000.0, 250.0]


def expect(error, fn):
    try:
        fn()
    except error:
        return
    raise AssertionError(f'expected {error.__name__}')


def test_a_noiseless_fix_recovers_the_true_position():
    fix = solve(pseudoranges(TRUTH, SAT_COORDS), SAT_COORDS)
    for i in range(3):
        assert abs(fix[i] - TRUTH[i]) < 1e-3, (i, fix[i], TRUTH[i])


def test_the_clock_bias_falls_out_with_the_position():
    fix = solve(pseudoranges(TRUTH, SAT_COORDS), SAT_COORDS)
    assert abs(fix[3] - 250.0) < 1e-3, fix[3]


def test_a_small_range_error_moves_the_fix_only_a_little():
    offsets = [1.0, -0.6, 0.8, -0.9, 0.4]
    measured = [r + o for r, o in zip(pseudoranges(TRUTH, SAT_COORDS), offsets)]
    fix = solve(measured, SAT_COORDS)
    error = sum((fix[i] - TRUTH[i]) ** 2 for i in range(3)) ** 0.5
    assert error < 10.0, error


def test_four_satellites_is_the_minimum_and_fewer_is_rejected():
    three = SAT_COORDS[:3]
    expect(ValueError, lambda: solve(pseudoranges([6_378_000.0, 1_200_000.0, 400_000.0, 10.0], three), three))
    four = SAT_COORDS[:4]
    solve(pseudoranges([6_378_000.0, 1_200_000.0, 400_000.0, 10.0], four), four)
