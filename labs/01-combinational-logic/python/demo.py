"""Print a truth table, its full sum of products, and the minimised form, so the
algebra does something you can watch."""

from bitlogic import expression, minimize, minterms_of


def show(table: int, n: int, label: str) -> None:
    rows = 1 << n
    print(f"\n{label}: truth table over {n} inputs")
    print("  row | " + " ".join(f"{i:>2}" for i in range(rows)))
    print("  out | " + " ".join(f"{(table >> i) & 1:>2}" for i in range(rows)))

    minterms = minterms_of(table, n)
    full = [(m, 0) for m in minterms]
    print(f"  sum of products (verbatim):       {expression(full, n) or '0'}")
    print(f"  sum of products (minimised):      {expression(minimize(minterms, n), n)}")

    # A don't-care lets the minimiser merge a term it otherwise could not.
    free_row = next((r for r in range(rows) if r not in minterms), None)
    if free_row is not None:
        free = minimize(minterms, n, dont_cares=[free_row])
        print(f"  row {free_row} treated as don't-care:      {expression(free, n)}")


def main() -> None:
    show(0b1001_0110, 3, "Three-input parity (A XOR B XOR C)")
    show(0b1110_1000, 3, "Three-input majority (at least two inputs high)")


if __name__ == "__main__":
    main()
