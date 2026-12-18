"""Walk the trades, so each one becomes a number you can see."""

from tradeoffs import (
    FULL_NAMES,
    cap_choice,
    downtime_minutes,
    expected_lost_writes,
    pacelc,
    write_latency_ms,
)


def main() -> None:
    print("CAP: keep two, give up one")
    for keep in ("CA", "CP", "AP"):
        lost = cap_choice(keep)
        print(f"  keep {keep} -> give up {lost} ({FULL_NAMES[lost]})")

    print("\nPACELC labels")
    for p, e in (("PA", "EL"), ("PC", "EC"), ("PA", "EC")):
        print(f"  partition {p}, normal {e} -> {pacelc(p, e)}")

    print("\nAvailability and durability as numbers")
    for nines in (3, 4, 5):
        print(f"  {nines} nines  ->  {downtime_minutes(nines):.3f} min/year down")
    print(f"  6 nines over 1e9 writes  ->  {expected_lost_writes(6, 1e9):.0f} lost")

    print("\nConsistency against latency")
    for strong in (True, False):
        label = "strong" if strong else "eventual"
        print(f"  {label:8} write with a 50 ms round trip: {write_latency_ms(1.0, 50.0, strong):.1f} ms")


if __name__ == "__main__":
    main()
