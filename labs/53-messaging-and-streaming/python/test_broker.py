"""Pin the at-least-once behaviour to known counts, so the duplicate is shown and the
dedupe is checked, and the dead-letter path and the log offsets are verified."""

from broker import Broker, Message, Stream, Worker


def test_backpressure_refuses_when_full():
    b = Broker(capacity=1)
    assert b.produce(Message('k1', 'a'))
    assert not b.produce(Message('k2', 'b'))
    assert b.produced == 1


def test_a_lost_ack_causes_a_duplicate():
    b = Broker(capacity=10, max_retries=3)
    for i in range(3):
        b.produce(Message(f'k{i}', f'm{i}'))
    w = Worker(idempotent=False)
    w.deliver_all(b, ack_lost=True)
    assert b.produced == 3
    assert w.delivered == 6  # each message delivered twice
    assert w.applied == 6  # the effect applied twice
    assert w.duplicates == 0


def test_an_idempotent_consumer_applies_once():
    b = Broker(capacity=10, max_retries=3)
    for i in range(3):
        b.produce(Message(f'k{i}', f'm{i}'))
    w = Worker(idempotent=True)
    w.deliver_all(b, ack_lost=True)
    assert w.delivered == 6
    assert w.applied == 3  # deduped back to the produced count
    assert w.duplicates == 3


def test_a_failing_message_goes_to_the_dead_letter_queue():
    b = Broker(capacity=10, max_retries=3)
    b.produce(Message('bad', 'x'))
    w = Worker(idempotent=True)
    w.deliver_all(b, fail={'bad'})
    assert b.dlq and b.dlq[0].key == 'bad'
    assert w.applied == 0
    assert w.delivered == 3  # retried up to the limit, then set aside


def test_two_groups_read_the_same_log():
    s = Stream()
    for i in range(4):
        s.append(Message(f'k{i}', f'm{i}'))
    chunk_a, off_a = s.read(0, 2)
    chunk_b, off_b = s.read(0, 4)
    assert [m.key for m in chunk_a] == ['k0', 'k1']
    assert off_a == 2
    assert off_b == 4
    assert len(chunk_b) == 4
