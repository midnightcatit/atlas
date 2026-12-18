"""Show the model of the two cliffs, summarize a set of latency samples instead of
averaging them, and hammer a sharded counter."""

import time

from benchkit import ShardedCounter, hammer_sharded, stride_sweep, summarize

THREADS = 8
PER_THREAD = 100_000


def main() -> None:
    print('stride sweep: 64 elements, 8 per cache line')
    print(f'  {"stride":>6}  {"lines/access":>12}')
    for stride, lpa in stride_sweep(64, 8, [1, 2, 4, 8, 16, 32, 64]):
        print(f'  {stride:>6}  {lpa:>12.3f}')

    print('\nsummarize beats an average: 1000 samples, 5 percent are slow')
    samples = [40] * 950 + [900_000] * 50
    stats = summarize(samples)
    average = sum(samples) // len(samples)
    print(f'  average {average} ns, median {stats.median} ns, p99 {stats.p99} ns')
    print('  the average sits between the two populations; the median and p99 name them')

    print(f'\n{THREADS} threads x {PER_THREAD} increments, one shard each')
    counter = ShardedCounter(THREADS)
    t0 = time.perf_counter()
    hammer_sharded(counter, THREADS, PER_THREAD)
    t1 = time.perf_counter()
    print(f'  sum {counter.sum()} of {THREADS * PER_THREAD} in {t1 - t0:.3f}s')
    print(f'  each slot is padded to {counter.slot_bytes()} bytes in a real build')


if __name__ == '__main__':
    main()
