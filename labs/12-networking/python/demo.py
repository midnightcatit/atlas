"""Echo a message over UDP and TCP and time each, then lay out a frame and read it
back, so the API and the wire format are both something you ran."""

import time

from netlab import build_udp_frame, parse_udp_frame, tcp_round_trip, udp_round_trip


def timed(label: str, fn, payload: bytes) -> None:
    t0 = time.perf_counter_ns()
    out = fn(payload)
    t1 = time.perf_counter_ns()
    ok = 'ok' if out == payload else 'MISMATCH'
    print(f'  {label:<6} {len(payload):>3} bytes  {(t1 - t0) / 1000:>8.1f} us  {ok}')


def main() -> None:
    print('loopback echo round trips')
    for payload in (b'x', b'quote', b'a' * 64):
        timed('udp', udp_round_trip, payload)
        timed('tcp', tcp_round_trip, payload)

    print('\nframe encapsulation')
    frame = build_udp_frame(
        bytes([0xDE, 0xAD, 0xBE, 0xEF, 0x00, 0x01]),
        bytes([0xDE, 0xAD, 0xBE, 0xEF, 0x00, 0x02]),
        bytes([10, 0, 0, 1]),
        bytes([10, 0, 0, 2]),
        40000,
        40001,
        b'quote',
    )
    parsed = parse_udp_frame(frame)
    print(f'  frame length {len(frame)} bytes (14 eth + 20 ip + 8 udp + 5 payload)')
    print(f'  parsed: {parsed.src_ip} -> {parsed.dst_ip}  ports {parsed.src_port} -> {parsed.dst_port}')
    print(f'  payload {parsed.payload!r}')


if __name__ == '__main__':
    main()
