"""Pin the ring to an exact order and drop count, and the copy model to the numbers
the module's chart draws."""

from ringpath import Path, Ring, produce_n


def test_packets_come_out_in_the_order_they_went_in():
    ring = Ring(4)
    for p in range(4):
        assert ring.push(p)
    out = []
    while True:
        packet = ring.pop()
        if packet is None:
            break
        out.append(packet)
    assert out == [0, 1, 2, 3]


def test_a_full_ring_drops_and_reports_it():
    ring = Ring(4)
    pushed, dropped = produce_n(ring, 6)
    assert (pushed, dropped) == (4, 2)
    assert len(ring) == 4
    assert ring.is_full()


def test_the_ring_wraps_and_keeps_the_order():
    ring = Ring(4)
    for p in range(10):
        assert ring.push(p)
        assert ring.pop() == p
    assert ring.is_empty()


def test_draining_a_batch_stops_at_the_end():
    ring = Ring(8)
    produce_n(ring, 10)  # 8 fit, 2 dropped
    assert ring.drain(4) == [0, 1, 2, 3]
    assert len(ring) == 4
    assert ring.drain(100) == [4, 5, 6, 7]
    assert ring.is_empty()


def test_the_copy_model_matches_the_bypass_spectrum():
    assert Path.SOCKET.copies() == 2
    assert Path.IO_URING.copies() == 1
    assert Path.AF_XDP.copies() == 1
    assert Path.DPDK.copies() == 0
    assert Path.RDMA.copies() == 0
    assert Path.SOCKET.syscalls_per_message() == 1
    assert Path.IO_URING.syscalls_per_message() == 0
