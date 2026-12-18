"""Push a burst of packets through the ring one at a time and then in batches, and
print the copy count for each receive path, so backpressure and the copy model are
both visible."""

from ringpath import Path, Ring, produce_n


def main() -> None:
    print('a ring of 8 slots, a producer of 20 packets')
    ring = Ring(8)
    pushed, dropped = produce_n(ring, 20)
    print(f'  pushed {pushed}, dropped {dropped}, live {len(ring)}')

    print('\n  one at a time:')
    got = []
    while True:
        packet = ring.pop()
        if packet is None:
            break
        got.append(packet)
    print(f'    drained {got}')

    ring = Ring(8)
    produce_n(ring, 20)
    print('  in batches of four:')
    batches = 0
    while not ring.is_empty():
        batch = ring.drain(4)
        if not batch:
            break
        batches += 1
        print(f'    batch {batches}: {batch}')

    print('\ncopy count per received byte, by path')
    for path in Path:
        print(f'  {path.value:<9} copies {path.copies()}  syscalls/message {path.syscalls_per_message()}')


if __name__ == '__main__':
    main()
