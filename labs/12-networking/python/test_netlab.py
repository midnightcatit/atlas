"""Pin the echo to return exactly what was sent, and the frame headers to the
protocol offsets and length arithmetic."""

import struct

from netlab import (
    BadLength,
    ETH_HEADER,
    IPV4_HEADER,
    NotIPv4,
    NotUdp,
    ParsedFrame,
    TooShort,
    UDP_HEADER,
    build_udp_frame,
    parse_udp_frame,
    tcp_round_trip,
    udp_round_trip,
)


def expect(error, fn):
    try:
        fn()
    except error as e:
        return e
    raise AssertionError(f'expected {error.__name__}')


def test_udp_echo_returns_the_same_bytes():
    assert udp_round_trip(b'hello over udp') == b'hello over udp'


def test_tcp_echo_returns_the_same_bytes():
    assert tcp_round_trip(b'hello over tcp') == b'hello over tcp'


def test_a_frame_is_headers_plus_payload():
    frame = build_udp_frame(b'\xde\xad\xbe\xef\x00\x01', b'\xde\xad\xbe\xef\x00\x02',
                            bytes([10, 0, 0, 1]), bytes([10, 0, 0, 2]), 40000, 40001, b'quote')
    assert len(frame) == ETH_HEADER + IPV4_HEADER + UDP_HEADER + 5


def test_the_round_trip_parses_back_to_the_same_fields():
    frame = build_udp_frame(bytes([1, 2, 3, 4, 5, 6]), bytes([7, 8, 9, 10, 11, 12]),
                            bytes([192, 168, 0, 1]), bytes([192, 168, 0, 2]), 1234, 5678, b'px')
    assert parse_udp_frame(frame) == ParsedFrame(
        dst_mac=bytes([1, 2, 3, 4, 5, 6]),
        src_mac=bytes([7, 8, 9, 10, 11, 12]),
        src_ip=bytes([192, 168, 0, 1]),
        dst_ip=bytes([192, 168, 0, 2]),
        src_port=1234,
        dst_port=5678,
        payload=b'px',
    )


def test_the_ip_total_length_covers_header_and_udp():
    frame = build_udp_frame(b'\x00' * 6, b'\x00' * 6, b'\x00' * 4, b'\x00' * 4, 1, 2, b'\x00' * 8)
    ip_total = struct.unpack('!H', frame[16:18])[0]
    assert ip_total == IPV4_HEADER + UDP_HEADER + 8


def test_a_truncated_or_mistyped_frame_is_rejected():
    frame = build_udp_frame(b'\x00' * 6, b'\x00' * 6, b'\x00' * 4, b'\x00' * 4, 1, 2, b'data')

    expect(TooShort, lambda: parse_udp_frame(frame[:20]))

    wrong_type = frame[:12] + struct.pack('!H', 0x0806) + frame[14:]
    expect(NotIPv4, lambda: parse_udp_frame(wrong_type))

    wrong_proto = bytearray(frame)
    wrong_proto[ETH_HEADER + 9] = 6  # TCP
    expect(NotUdp, lambda: parse_udp_frame(bytes(wrong_proto)))

    bad_len = bytearray(frame)
    bad_len[16:18] = struct.pack('!H', 0xFFFF)
    expect(BadLength, lambda: parse_udp_frame(bytes(bad_len)))
