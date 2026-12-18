"""Print the truth tables and run the toy machine, so the lab does something you
can watch without a test runner."""

from gates import Machine, full_adder


def bit(value: bool) -> int:
    return int(value)


def main() -> None:
    print("Not, AND, OR, XOR, built from NAND")
    print("a b | not a  a&b  a|b  a^b")
    for a in (False, True):
        for b in (False, True):
            print(
                f"{bit(a)} {bit(b)} |   {bit(not a)}    {bit(a and b)}    "
                f"{bit(a or b)}    {bit(a != b)}"
            )

    print("\nFull adder")
    print("a b cin | sum cout")
    for a in (False, True):
        for b in (False, True):
            for cin in (False, True):
                s, cout = full_adder(a, b, cin)
                print(f"{bit(a)} {bit(b)}  {bit(cin)}  |  {bit(s)}   {bit(cout)}")


    print("\nAccumulator machine: load 5, add 3, xor 6, sub 1, halt")
    m = Machine()
    m.run([("load", 5), ("add", 3), ("xor", 6), ("sub", 1), ("halt",)])
    print(f"accumulator = {m.acc}, halted = {m.halted}")


if __name__ == "__main__":
    main()
