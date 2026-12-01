"""Print a walk, a spread table, and a Monte Carlo price, so the process does
something you can watch."""

import math

from probability import black_scholes_call, gbm_terminal, make_rng, monte_carlo_call, random_walk


def main() -> None:
    rng = make_rng(20261201)

    print("Random walk, 12 steps")
    walk = random_walk(rng, 12)
    print("  " + " ".join(f"{p:+d}" for p in walk))

    print("\nSpread grows like the square root of the step count")
    print("  steps |    std | sqrt(steps)")
    for steps in (25, 100, 400, 1600):
        finals = [random_walk(rng, steps)[-1] for _ in range(4000)]
        mean = sum(finals) / len(finals)
        std = math.sqrt(sum((x - mean) ** 2 for x in finals) / len(finals))
        print(f"  {steps:>5} | {std:>6.1f} | {math.sqrt(steps):>11.1f}")

    print("\nEuropean call, spot 100, strike 100, rate 5%, vol 20%, one year")
    bs = black_scholes_call(100.0, 100.0, 0.05, 0.2, 1.0)
    print(f"  Black-Scholes value: {bs:.3f}")
    for paths in (1000, 10000, 100000):
        mc = monte_carlo_call(rng, 100.0, 100.0, 0.05, 0.2, 1.0, paths)
        print(f"  Monte Carlo {paths:>6} paths: {mc:.3f}")

    print("\nA few terminal prices")
    for _ in range(4):
        print(f"  {gbm_terminal(rng, 100.0, 0.05, 0.2, 1.0):.2f}")


if __name__ == "__main__":
    main()
