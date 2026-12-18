"""Pin the ordering model to the outcomes the module claims, and the counter to an
exact total, so a lost update fails the run."""

from memmodel import CasCounter, ShardedCounter, StoreBuffer, hammer, hammer_sharded


def test_unordered_publish_lets_a_reader_see_the_flag_before_the_payload():
    buf = StoreBuffer()
    buf.produce()
    assert buf.reader_sees() == (0, 1)


def test_release_then_acquire_orders_the_payload_before_the_flag():
    buf = StoreBuffer()
    buf.produce()
    buf.release()
    assert buf.reader_sees() == (1, 1)

    buf2 = StoreBuffer()
    buf2.produce()
    buf2.acquire()
    assert buf2.reader_sees() == (1, 1)


def test_compare_and_swap_counter_loses_no_increments():
    counter = CasCounter()
    hammer(counter, 4, 20_000)
    assert counter.get() == 80_000


def test_sharded_counter_sums_to_the_same_total():
    counter = ShardedCounter(4)
    hammer_sharded(counter, 4, 20_000)
    assert counter.sum() == 80_000


def test_shards_can_be_summed_as_they_are_added():
    counter = ShardedCounter(3)
    counter.add(0, 5)
    counter.add(1, 7)
    counter.add(2, 11)
    counter.add(3, 1)  # index 3 wraps back to shard 0
    assert counter.sum() == 24
