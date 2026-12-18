"""Pin the feed handler to a known byte stream and an exact decoded book, confirm
a sequence gap is detected and not applied, and check per-stage timing against a
step clock so the numbers are exact. Standard library only."""

from feed import OrderBook, Sequencer, decode_stream, encode_message, process_stream


def known_stream() -> bytes:
    buf = b''
    buf += encode_message(1, 'A', 100, 1_000, 50)
    buf += encode_message(2, 'A', 101, 1_010, 30)
    buf += encode_message(3, 'E', 100, 0, 20)
    buf += encode_message(4, 'X', 101, 0, 0)
    return buf


def test_decode_reads_the_wire_format_exactly():
    msgs = decode_stream(known_stream())
    assert len(msgs) == 4
    assert msgs[0].seq == 1 and msgs[0].kind == 'A'
    assert msgs[0].order_id == 100 and msgs[0].price == 1_000 and msgs[0].size == 50
    assert msgs[2].kind == 'E'
    assert msgs[3].kind == 'X'


def test_the_book_applies_add_execute_and_cancel():
    book = OrderBook()
    seq = Sequencer()
    process_stream(known_stream(), book, seq, lambda: 0)
    # Order 100 was reduced from 50 to 30, order 101 was cancelled.
    assert book.orders[100] == [1_000, 30]
    assert 101 not in book.orders
    assert len(book) == 1


def test_a_gap_is_flagged_and_a_duplicate_dropped():
    seq = Sequencer()
    assert seq.check(1) == 'ok'
    assert seq.check(2) == 'ok'
    assert seq.check(4) == 'gap'  # 3 is missing
    assert seq.gaps == [(3, 3)]
    assert seq.check(2) == 'duplicate'


def test_a_gap_message_is_skipped_by_the_pipeline():
    buf = b''
    buf += encode_message(1, 'A', 100, 1_000, 50)
    buf += encode_message(3, 'A', 300, 1_030, 10)  # 2 is missing

    book = OrderBook()
    seq = Sequencer()
    process_stream(buf, book, seq, lambda: 0)

    assert len(book) == 1, "only the in-sequence add should be applied"
    assert 100 in book.orders
    assert 300 not in book.orders, "the out-of-sequence add must be skipped"


def test_per_stage_timing_is_exact_with_a_step_clock():
    ticks = [0]

    def clock() -> int:
        ticks[0] += 10
        return ticks[0]

    book = OrderBook()
    seq = Sequencer()
    times = process_stream(known_stream(), book, seq, clock)

    # Four messages: one decode span, four sequencer spans, four update spans.
    assert times['decode'] == 10
    assert times['sequencer'] == 40
    assert times['update'] == 40
