"""Demo for lab 19: show the batching trade as two numbers that move in opposite
directions, then show a fixed pipeline latency.

Run it with ``python demo.py``. An accelerator with a 5 microsecond launch and a
0.05 microsecond per-item cost is modelled across batch sizes. Latency per batch
climbs with the batch while throughput climbs faster and flattens, which is the
whole trade, and then a fixed pipeline is summed stage by stage.
"""

from __future__ import annotations

from accel import batch_count, per_item_overhead_us, pipeline_latency_us, throughput, total_time_us

LAUNCH_US = 5.0
PER_ITEM_US = 0.05
ITEMS = 4096


def main() -> None:
    print(f"accelerator: {LAUNCH_US} us launch, {PER_ITEM_US} us per item, {ITEMS} items\n")
    print(f"{'batch':>6}  {'batches':>7}  {'latency us':>10}  {'items/us':>9}  {'launch/item':>11}")
    for batch in [1, 2, 4, 8, 16, 32, 64, 128, 256]:
        t = total_time_us(ITEMS, batch, LAUNCH_US, PER_ITEM_US)
        tp = throughput(ITEMS, t)
        oh = per_item_overhead_us(batch, LAUNCH_US)
        print(f"{batch:>6}  {batch_count(ITEMS, batch):>7}  {t:>10.2f}  {tp:>9.3f}  {oh:>11.4f}")

    stages = [0.05, 0.08, 0.12, 0.03, 0.06]
    print("\nhardware pipeline, per-stage latency in us")
    for i, s in enumerate(stages):
        print(f"  stage {i}: {s:.2f} us")
    print(f"  fixed end-to-end latency: {pipeline_latency_us(stages):.2f} us, same for every message")


if __name__ == "__main__":
    main()
