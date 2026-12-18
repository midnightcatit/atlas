"""Demo for lab 18: exercise the pool to exhaustion, then compare two first-touch
layouts over the same buffer.

Run it with ``python demo.py``. The output shows the pool refusing rather than
growing, then the remote-access count for a split layout (zero) against a
single-touch layout (every access to the far half crosses).
"""

from __future__ import annotations

from memory_pool import MemoryPool, first_touch, remote_accesses


def main() -> None:
    pool = MemoryPool(block_size=64, block_count=8)
    print(f"pool: {pool.block_count} blocks of {pool.block_size} bytes")

    order = []
    for _ in range(pool.block_count):
        order.append(pool.alloc())
    print(f"allocated blocks: {order}")
    print(f"available after filling: {pool.available()}")
    print(f"next alloc when exhausted: {pool.alloc()}")

    pool.free(order[0])
    pool.free(order[1])
    print(f"freed two blocks, available now: {pool.available()}")
    print(f"reuses the last freed block: {pool.alloc() == order[1]}")
    print(f"total allocations served: {pool.allocations()}")

    pages = 8
    print("\nfirst-touch placement over an 8-page buffer, 2 nodes")

    # Split layout: each node touches its own half, then reads its own half.
    split_setup = [(p, 0 if p < pages // 2 else 1) for p in range(pages)]
    split_reads = split_setup
    split_home = first_touch(split_setup)
    print(f"  split setup  -> home nodes {[split_home[p] for p in range(pages)]}")
    print(f"  split reads  -> remote accesses {remote_accesses(split_reads, split_home)}")

    # Single layout: node 0 touches everything, then node 1 reads the far half.
    single_setup = [(p, 0) for p in range(pages)]
    single_reads = [(p, 1) for p in range(pages // 2)]
    single_home = first_touch(single_setup)
    print(f"  single setup -> home nodes {[single_home[p] for p in range(pages)]}")
    print(f"  node 1 reads -> remote accesses {remote_accesses(single_reads, single_home)}")


if __name__ == "__main__":
    main()
