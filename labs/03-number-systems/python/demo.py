"""Print the two's complement table, a fixed-point example, and an adder and
multiplier check, so the conventions do something you can watch."""

from numbers import cla_add, from_fixed, mul_shift_add, ripple_add, sign_extend, to_fixed


def main() -> None:
    print("Eight bits, three readings")
    print("  bits | unsigned | signed")
    for byte in (0b0000_0011, 0b0111_1111, 0b1000_0000, 0b1111_1111):
        print(f"  {byte:08b} | {byte:>8} | {sign_extend(byte, 8):>6}")

    print("\nFixed point Q7.8")
    for value in (3.5, 0.25, -1.75, 0.001):
        raw = to_fixed(value, 8)
        print(f"  {value:>7} -> raw {raw:>6} -> back {from_fixed(raw, 8):>8}")

    print("\nAdders agree (ripple vs carry-lookahead)")
    for a, b in ((0x1F, 0x01), (0x800, 0x800), (0xABC, 0x123)):
        print(f"  {a:#05x} + {b:#05x}: ripple {ripple_add(a, b, 12)} cla {cla_add(a, b, 12)}")

    print("\nShift-add multiply")
    for a, b in ((12, 11), (255, 255), (65535, 3)):
        print(f"  {a} * {b} = {mul_shift_add(a, b)}")


if __name__ == "__main__":
    main()
