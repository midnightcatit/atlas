"""Print epsilon, a cancellation table, a summation comparison, and a root find,
so the failure modes are visible rather than asserted."""

import math

from numerics import (
    bisection,
    kahan_sum,
    machine_epsilon,
    naive_cos_ratio,
    newton,
    plain_sum,
    stable_cos_ratio,
    ulp,
)


def main() -> None:
    print(f"Machine epsilon: {machine_epsilon():.3e}")
    print(f"ulp(1.0):       {ulp(1.0):.3e}")
    print(f"ulp(1024.0):    {ulp(1024.0):.3e}")

    print("\n(1 - cos x)/x^2, naive against stable")
    print("     x     |     naive |    stable")
    for k in range(1, 10):
        x = 10.0**-k
        print(f"  1e-{k:<2} | {naive_cos_ratio(x):>10.6f} | {stable_cos_ratio(x):>9.6f}")

    print("\nSumming 1.0 plus a thousand copies of 1e-16")
    values = [1.0] + [1e-16] * 1000
    print(f"  plain sum:  {plain_sum(values):.20f}")
    print(f"  Kahan sum:  {kahan_sum(values):.20f}")
    print(f"  expected:   {1.0 + 1e-13:.20f}")

    print("\nRoot of x^2 - 2 = 0")
    f = lambda x: x * x - 2.0
    df = lambda x: 2.0 * x
    root_b, steps_b = bisection(f, 1.0, 2.0)
    root_n, steps_n = newton(f, df, 1.0)
    print(f"  bisection: {root_b:.15f} in {steps_b} steps")
    print(f"  newton:    {root_n:.15f} in {steps_n} steps")
    print(f"  sqrt(2):   {math.sqrt(2.0):.15f}")


if __name__ == "__main__":
    main()
