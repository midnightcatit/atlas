"""Walk the stack, and add up what a request pays as it crosses each boundary."""

from abstraction import LAYERS, cost_of, dominant_leak, hides_at, path_cost, ratio


def main() -> None:
    print("The stack, bottom to top")
    for name, cost, hides in LAYERS:
        print(f"  {name:20} {cost:>9,} ns   hides: {hides}")

    print("\nAn in-process call")
    local = ["instruction set", "library and runtime"]
    print(f"  {' -> '.join(local)} = {path_cost(local):,} ns")

    print("\nA cross-region request")
    remote = ["instruction set", "caches and memory", "operating system", "network stack", "service and API"]
    print(f"  {' -> '.join(remote)} = {path_cost(remote):,} ns")
    print(f"  biggest leak: {dominant_leak(remote)}")

    print("\nThe spread")
    print(f"  a service call costs {ratio('service and API', 'instruction set'):,.0f}x an instruction")


if __name__ == "__main__":
    main()
