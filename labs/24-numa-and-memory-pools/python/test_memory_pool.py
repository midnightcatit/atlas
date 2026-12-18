"""Pin the pool to a known allocation count and confirm a freed block is reused,
then check the first-touch placement for a split layout and a single-touch one.
Standard library only, so the tests run under pytest or by calling each function
directly."""

from memory_pool import MemoryPool, first_touch, remote_accesses


def _raises(exc, match: str, fn) -> None:
    try:
        fn()
    except exc as e:
        assert match in str(e), f"expected {match!r} in {e!r}"
    else:
        raise AssertionError(f"expected {exc.__name__} to be raised")


def test_alloc_hands_out_every_block_then_stops():
    pool = MemoryPool(64, 4)
    blocks = [pool.alloc() for _ in range(4)]
    assert pool.available() == 0
    assert pool.in_use() == 4
    assert sorted(blocks) == [0, 1, 2, 3]
    assert pool.alloc() is None, "an exhausted pool must refuse"
    assert pool.allocations() == 4


def test_a_freed_block_is_reused_before_any_new_one():
    pool = MemoryPool(64, 3)
    a = pool.alloc()
    pool.alloc()
    pool.alloc()
    assert pool.alloc() is None
    pool.free(a)
    assert pool.available() == 1
    assert pool.alloc() == a
    assert pool.allocations() == 4


def test_block_addresses_are_index_times_block_size():
    pool = MemoryPool(128, 8)
    assert pool.block_address(0) == 0
    assert pool.block_address(3) == 384
    assert pool.block_size == 128


def test_freeing_a_block_twice_raises():
    pool = MemoryPool(64, 2)
    a = pool.alloc()
    pool.free(a)
    _raises(ValueError, "not checked out", lambda: pool.free(a))


def test_split_first_touch_is_all_local():
    # Four pages, first two touched by node 0, last two by node 1.
    setup = [(0, 0), (1, 0), (2, 1), (3, 1)]
    home = first_touch(setup)
    reads = [(0, 0), (1, 0), (2, 1), (3, 1)]
    assert remote_accesses(reads, home) == 0


def test_single_first_touch_forces_remote_reads():
    # Node 0 writes every page, then node 1 reads all four.
    setup = [(0, 0), (1, 0), (2, 0), (3, 0)]
    home = first_touch(setup)
    reads = [(0, 1), (1, 1), (2, 1), (3, 1)]
    assert remote_accesses(reads, home) == 4


def test_first_touch_keeps_only_the_first_writer():
    # Page 2 is written by node 1 first, then by node 0; it stays on node 1.
    home = first_touch([(2, 1), (2, 0)])
    assert home[2] == 1
