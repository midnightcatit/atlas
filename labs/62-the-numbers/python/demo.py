"""Show the ladder, a path, and the shape of a queue, so the numbers do something
you can watch."""

from numbers import LATENCY_NS, littles_law, path_latency, percentile, queue_wait


def main() -> None:
    print("The ladder (nanoseconds)")
    for name, ns in LATENCY_NS.items():
        print(f"  {name:8} {ns:>12,} ns")

    print("\nA path")
    path = ["l1", "l3", "dram", "dc_rtt", "dram", "l1"]
    print(f"  {' -> '.join(path)} = {path_latency(path):,} ns")

    print("\nPercentiles of a sample")
    sample = [float(i) for i in range(1, 101)]
    for p in (0.5, 0.9, 0.99):
        print(f"  p{int(p * 100):<3} {percentile(sample, p)}")

    print("\nQueue wait as utilization climbs (1 s service)")
    for u in (0.0, 0.5, 0.8, 0.9, 0.95, 0.99):
        print(f"  util {u:<4} wait {queue_wait(1.0, u):.2f} s")

    print(f"\nLittle's law: 1000 req/s in flight for 0.05 s -> {littles_law(1000, 0.05)}")


if __name__ == "__main__":
    main()
