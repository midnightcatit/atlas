"""Step a flip-flop and a sequence detector, and print the trace, so the timing is
something you can watch rather than assemble in your head."""

from sequential import Dff, SeqDetector


def main() -> None:
    print("D flip-flop: Q samples D only on the rising edge")
    ff = Dff()
    clk = [False, True, True, False, True, True, False, True]
    d = [True, True, False, False, False, True, True, True]
    print("  clk | " + " ".join("1" if c else "0" for c in clk))
    print("  d   | " + " ".join("1" if v else "0" for v in d))
    print("  q   | " + " ".join("1" if ff.tick(c, v) else "0" for c, v in zip(clk, d)))

    print("\nSequence detector for 101")
    det = SeqDetector()
    bits = [1, 0, 1, 1, 0, 1]
    print("  in  | " + " ".join(str(b) for b in bits))
    print("  out | " + " ".join("1" if det.step(b) else "0" for b in bits))


if __name__ == "__main__":
    main()
