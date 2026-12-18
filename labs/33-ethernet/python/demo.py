"""Build a frame, read it back, then corrupt a bit and watch the checksum reject it."""

from ethernet import MIN_FRAME, PREAMBLE, SFD, build_frame, check_frame, verify_residue


def main() -> None:
    dst = bytes([0xDE, 0xAD, 0xBE, 0xEF, 0x00, 0x01])
    src = bytes([0xDE, 0xAD, 0xBE, 0xEF, 0x00, 0x02])
    frame = build_frame(dst, src, 0x0800, b'quote')

    print('frame on the wire')
    print(f'  total {len(frame)} bytes  (7 preamble + 1 sfd + {MIN_FRAME} frame)')
    print(f'  preamble {frame[0]:#04x}, sfd {frame[7]:#04x}')
    print(f'  dst {frame[8:14].hex(":")}')
    print(f'  src {frame[14:20].hex(":")}')
    print(f'  type {frame[20:22].hex(":")}')
    print(f'  checksum {frame[-4:].hex(":")}')

    parsed = check_frame(frame)
    print(f'  parsed payload {parsed.payload[:5]!r}')
    print(f'  checksum residue check: {verify_residue(frame)}')

    damaged = bytearray(frame)
    damaged[30] ^= 0x01
    try:
        check_frame(bytes(damaged))
        print('  corrupted frame: WRONGLY ACCEPTED')
    except Exception as e:
        print(f'  corrupted frame rejected: {type(e).__name__}')

    print(f'\nconstants: preamble {PREAMBLE:#04x}, sfd {SFD:#04x}, min frame {MIN_FRAME}')


if __name__ == '__main__':
    main()
