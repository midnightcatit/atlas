"""Pin the ring's order and count to values worked out by hand, and wrap it many
times to show no value is lost or reordered. Standard library only, so the tests
run under pytest or by calling each function directly."""

from ring import RingBuffer


def _raises(exc, match: str, fn) -> None:
    """A tiny stand-in for pytest.raises, so the tests need nothing but the stdlib."""
    try:
        fn()
    except exc as e:
        assert match in str(e), f"expected {match!r} in {e!r}"
    else:
        raise AssertionError(f"expected {exc.__name__} to be raised")


def test_values_come_out_in_the_order_they_went_in():
    ring = RingBuffer(8)
    for i in range(1, 6):
        assert ring.push(i)
    for i in range(1, 6):
        assert ring.pop() == i
    assert ring.pop() is None


def test_a_full_ring_refuses_and_an_empty_ring_returns_none():
    ring = RingBuffer(4)
    assert ring.push(10)
    assert ring.push(11)
    assert ring.push(12)
    assert ring.push(13)
    assert ring.push(14) is False, "a full ring must refuse, not overwrite"
    assert len(ring) == 4
    assert ring.pop() == 10
    assert ring.push(14), "room appeared, so push must succeed again"


def test_wrapping_many_times_preserves_every_value():
    ring = RingBuffer(4)
    next_out = 0
    # Push and pop in a pattern that wraps the four-slot ring dozens of times.
    for i in range(100):
        assert ring.push(i)
        if len(ring) == ring.capacity():
            assert ring.pop() == next_out
            next_out += 1
    while True:
        v = ring.pop()
        if v is None:
            break
        assert v == next_out
        next_out += 1
    assert next_out == 100


def test_len_tracks_a_hand_stepped_sequence():
    ring = RingBuffer(8)
    assert ring.is_empty()
    assert len(ring) == 0
    ring.push(1)
    ring.push(2)
    ring.push(3)
    assert len(ring) == 3
    ring.pop()
    ring.pop()
    assert len(ring) == 1
    assert not ring.is_empty()


def test_twelve_wraps_of_a_four_slot_ring_keep_the_capacity_bound():
    ring = RingBuffer(4)
    # Push exactly one capacity worth and confirm it is full, then drain and
    # confirm it is empty, repeatedly, so the cursors cross the wrap point.
    for turn in range(12):
        for i in range(4):
            assert ring.push(turn * 4 + i)
        assert ring.is_full()
        for i in range(4):
            assert ring.pop() == turn * 4 + i
        assert ring.is_empty()


def test_a_non_power_of_two_capacity_is_rejected():
    _raises(ValueError, "power of two", lambda: RingBuffer(3))


def test_a_non_positive_capacity_is_rejected():
    _raises(ValueError, "positive", lambda: RingBuffer(0))
