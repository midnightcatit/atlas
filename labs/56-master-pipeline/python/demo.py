"""Walk the pipeline and read the budget, stage by stage."""

from pipeline import (
    STAGES,
    bottleneck,
    cost_of,
    path_budget,
    request_total,
    stage_order,
    throughput_per_sec,
)


def main() -> None:
    print("The pipeline, a bit to a request")
    for name, cost, hides in STAGES:
        print(f"  {name:12} {cost:>12,} ns   hides: {hides}")
    print(f"  {'total':12} {request_total():>12,} ns")

    print("\nA short machine-only path")
    local = ["bit", "gate", "register", "instruction", "cache"]
    print(f"  {' -> '.join(local)} = {path_budget(local):,} ns")

    print("\nThe whole line, a bit to a request")
    full = stage_order()
    print(f"  budget     = {path_budget(full):,} ns")
    print(f"  bottleneck = {bottleneck(full)}")
    print(f"  throughput = {throughput_per_sec(full):,.2f} ops/s, set by the slowest stage")

    print("\nRemoving the bottleneck")
    without = [s for s in full if s != "consensus"]
    print(f"  without consensus: {path_budget(without):,} ns")


if __name__ == "__main__":
    main()
