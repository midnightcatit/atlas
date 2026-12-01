"""Run a few address traces through the cache at one, two, and four ways, so the
effect of associativity is a number and not a claim."""

from cache import Cache, looping, sequential, strided

SIZE = 256
LINE = 64
WAYS = [1, 2, 4]


def sweep(label: str, trace: list[int]) -> None:
    row = f"{label:<24}"
    for ways in WAYS:
        cache = Cache(SIZE, ways, LINE)
        cache.run(trace)
        row += f"{cache.hit_rate() * 100:>10.1f}% "
    print(row)


def main() -> None:
    print(f"cache: {SIZE} bytes total, {LINE}-byte lines, LRU replacement\n")

    header = f"{'trace':<24}" + "".join(f"{ways:>10}w " for ways in WAYS)
    print(header)

    sweep('sequential (16 lines)', sequential(16, LINE, 2))
    sweep('strided (stride 128)', strided(16, 128))
    sweep('loop over 4 lines', looping(4, LINE, 8))

    print('\nconflict: two tags sharing one set, alternating (0, 256, 0, 256, ...)')
    trace = [(i % 2) * 256 for i in range(16)]
    for ways in WAYS:
        cache = Cache(SIZE, ways, LINE)
        cache.run(trace)
        label = f'{ways} way' + ('s' if ways > 1 else ' ')
        print(f'  {label:<6} {cache.hits:>2}/{cache.accesses()} hits ({cache.hit_rate() * 100:.0f}%)')

    print('\nconflict: three tags sharing one set, in turn (0, 256, 512, ...)')
    trace = [(i % 3) * 256 for i in range(15)]
    for ways in WAYS:
        cache = Cache(SIZE, ways, LINE)
        cache.run(trace)
        label = f'{ways} way' + ('s' if ways > 1 else ' ')
        print(f'  {label:<6} {cache.hits:>2}/{cache.accesses()} hits ({cache.hit_rate() * 100:.0f}%)')


if __name__ == '__main__':
    main()
