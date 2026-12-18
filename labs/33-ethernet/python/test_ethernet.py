"""Pin the field offsets and lengths, the minimum frame size, and the checksum to
the residue the standard defines."""

from ethernet import (
    MAX_PAYLOAD,
    MIN_FRAME,
    PREAMBLE,
    SFD,
    BadChecksum,
    BadPreamble,
    Frame,
    TooShort,
    build_frame,
    check_frame,
    crc32,
    verify_residue,
)


def expect(error, fn):
    try:
        fn()
    except error as e:
        return e
    raise AssertionError(f'expected {error.__name__}')


def test_the_fields_sit_at_the_standard_offsets():
    dst, src = bytes([1, 2, 3, 4, 5, 6]), bytes([7, 8, 9, 10, 11, 12])
    frame = build_frame(dst, src, 0x0800, b'quote')
    assert frame[:7] == bytes([PREAMBLE]) * 7
    assert frame[7] == SFD
    assert frame[8:14] == dst
    assert frame[14:20] == src
    assert int.from_bytes(frame[20:22], 'big') == 0x0800
    assert frame[22:27] == b'quote'


def test_a_short_payload_is_padded_to_the_minimum_frame():
    frame = build_frame(bytes(6), bytes(6), 0x0800, b'x')
    assert len(frame) == 8 + MIN_FRAME


def test_the_checksum_verifies_and_the_residue_holds():
    frame = build_frame(bytes([0xDE, 0xAD, 0, 0, 0, 1]), bytes([0xDE, 0xAD, 0, 0, 0, 2]),
                        0x0800, b'px')
    assert verify_residue(frame)
    parsed = check_frame(frame)
    assert parsed.payload[:2] == b'px'


def test_a_single_flipped_bit_fails_the_checksum():
    frame = bytearray(build_frame(bytes(6), bytes(6), 0x0800, b'a payload worth checking'))
    frame[30] ^= 0x01
    expect(BadChecksum, lambda: check_frame(bytes(frame)))
    assert not verify_residue(bytes(frame))


def test_a_bad_preamble_or_a_short_frame_is_rejected():
    frame = bytearray(build_frame(bytes(6), bytes(6), 0x0800, b'data'))
    frame[2] = 0x00
    expect(BadPreamble, lambda: check_frame(bytes(frame)))
    good = build_frame(bytes(6), bytes(6), 0x0800, b'data')
    expect(TooShort, lambda: check_frame(good[:40]))


def test_the_frame_reads_back_as_the_same_fields():
    dst, src = bytes([1, 2, 3, 4, 5, 6]), bytes([10, 11, 12, 13, 14, 15])
    frame = build_frame(dst, src, 0x86DD, b'hello')
    expected_payload = b'hello' + bytes(MIN_FRAME - 4 - 14 - 5)
    assert check_frame(frame) == Frame(dst=dst, src=src, ethertype=0x86DD, payload=expected_payload)


def test_the_crc_matches_a_known_vector():
    assert crc32(b'123456789') == 0xCBF43926
    assert MAX_PAYLOAD == 1500
