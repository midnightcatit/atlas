"""Run the I/O lab so the numbers move: a device dominating the path, the
scheduling policies over one queue, and the CPU cost of a copy with and without
DMA.

The lab module is loaded by path because its file name, io.py, collides with the
standard library io.
"""

from __future__ import annotations

import importlib.util
from pathlib import Path


def _load_lab():
    path = Path(__file__).with_name('io.py')
    spec = importlib.util.spec_from_file_location('io_lab', path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


lab = _load_lab()


def fmt_us(ns: int) -> str:
    if ns >= 1_000_000:
        return f'{ns / 1_000_000:.1f} ms'
    if ns >= 1_000:
        return f'{ns / 1_000:.1f} us'
    return f'{ns} ns'


def main() -> None:
    path = lab.read_path()
    total = lab.total_ns(path)
    print('the read path, per stage:')
    for name, ns in path:
        share = ns / total
        print(f'  {name:<14} {fmt_us(ns):>8}   {share * 100:5.1f}%')
    print(f'  {"total":<14} {fmt_us(total):>8}')
    print('  the device is the whole cost; every software stage above it rounds away.\n')

    queue = [98, 183, 37, 122, 14, 124, 65, 67]
    start = 53
    print(f'disk scheduling over {queue}, head at {start}:')
    print(f'  FCFS  total movement {lab.fcfs(queue, start):>4}')
    print(f'  SSTF  total movement {lab.sstf(queue, start):>4}')
    print(f'  SCAN  total movement {lab.scan(queue, start, 199, True):>4}  (up first)\n')

    mib = 1 << 20
    pio = lab.programmed_io_cpu_ops(mib, 8)
    print(f'moving 1 MiB as 8-byte words, CPU operations:')
    print(f'  programmed I/O  {pio:>8} operations  (two per word)')
    print(f'  DMA             {lab.DMA_SETUP_OPS:>8} operations  (one descriptor)\n')
    print(f'  is DMA cheaper here? {lab.dma_is_cheaper(mib, 8)}')


if __name__ == '__main__':
    main()
