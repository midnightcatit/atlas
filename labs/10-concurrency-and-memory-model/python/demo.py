"""Show the ordering model, then hammer a lock-free counter and a sharded one, so
the correctness and the contention story are both visible."""

import time

from memmodel import CasCounter, ShardedCounter, StoreBuffer, hammer, hammer_sharded

THREADS = 8
PER_THREAD = 50_000


def main() -> None:
    buf = StoreBuffer()
    print('store buffer model: writer stages payload = 1 then flag = 1')
    buf.produce()
    print(f'  unordered reader sees {buf.reader_sees()}   (flag set, payload still hidden)')
    buf.release()
    print(f'  after release store  {buf.reader_sees()}   (payload visible before the flag)')

    print(f'\n{THREADS} threads x {PER_THREAD} increments')
    c = CasCounter()
    t0 = time.perf_counter()
    hammer(c, THREADS, PER_THREAD)
    t1 = time.perf_counter()
    print(f'  compare-and-swap counter: {c.get()} of {THREADS * PER_THREAD} in {t1 - t0:.3f}s')

    s = ShardedCounter(THREADS)
    t0 = time.perf_counter()
    hammer_sharded(s, THREADS, PER_THREAD)
    t1 = time.perf_counter()
    print(f'  sharded counter:          {s.sum()} of {THREADS * PER_THREAD} in {t1 - t0:.3f}s')


if __name__ == '__main__':
    main()
