"""Each cell checked on its own, and the state machine checked against the
sequence it is supposed to find."""

from sequential import DLatch, Dff, Register8, SeqDetector, SrLatch, Synchronizer


def test_sr_latch_holds_its_value():
    latch = SrLatch()
    latch.drive(True, False)
    assert latch.q
    latch.drive(False, False)  # held
    assert latch.q
    latch.drive(False, True)
    assert not latch.q


def test_d_latch_is_transparent_while_enabled():
    latch = DLatch()
    assert latch.tick(True, True)
    assert not latch.tick(True, False)
    assert not latch.tick(False, True)  # closed: input ignored


def test_flip_flop_samples_only_on_the_rising_edge():
    ff = Dff()
    assert not ff.tick(False, True)  # clock low, no edge
    assert ff.tick(True, True)  # rising edge captures 1
    assert ff.tick(True, False)  # clock high, holds
    assert ff.tick(False, False)  # falling edge, holds
    assert not ff.tick(True, False)  # next rising edge captures 0


def test_register_captures_a_byte_on_the_edge():
    reg = Register8()
    reg.tick(False, 0xAB)  # no edge yet
    assert reg.value() == 0x00
    reg.tick(True, 0xAB)
    assert reg.value() == 0xAB
    reg.tick(False, 0x12)
    assert reg.value() == 0xAB  # held through the low phase


def test_synchronizer_delays_by_its_depth():
    sync = Synchronizer(2)
    assert not sync.push(True)  # stage 1
    assert sync.push(True)  # reaches stage 2
    assert sync.push(False)  # stage 1 drops, stage 2 still high
    assert not sync.push(False)


def test_sequence_detector_finds_101():
    det = SeqDetector()
    out = [det.step(b) for b in [True, False, True, True, False, True]]
    assert out == [False, False, True, False, False, True]
