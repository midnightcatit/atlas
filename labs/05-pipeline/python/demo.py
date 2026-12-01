"""Run the pipeline with and without forwarding, and compare the branch
predictors, so the mechanism does something you can watch."""

from pipeline import (
    cpi_with_branches,
    dependency_chain,
    independent,
    one_bit_misses,
    simulate,
    two_bit_misses,
)


def row(label, t):
    print(f'  {label:<26} cycles={t["cycles"]:>3}  stalls={t["stalls"]:>2}'
          f'  retired={t["retired"]}  CPI={t["cpi"]:.2f}')


def main():
    print('five independent instructions (no hazards):')
    row('forwarding on', simulate(independent(), True))
    row('forwarding off', simulate(independent(), False))

    print('\na dependency chain: a load, then four arithmetic ops that use results:')
    row('forwarding on', simulate(dependency_chain(), True))
    row('forwarding off', simulate(dependency_chain(), False))

    # A loop-closing branch: taken three times, not taken once, repeated.
    outcomes = [i % 4 != 3 for i in range(32)]
    real = two_bit_misses(outcomes)
    one = one_bit_misses(outcomes)
    base = simulate(independent(), True)
    print('\nbranch prediction on a taken, taken, taken, not-taken loop:')
    print(f'  two-bit misses       {real:>3} of {len(outcomes)}  '
          f'({100 * (len(outcomes) - real) / len(outcomes):.0f}% correct)')
    print(f'  one-bit misses       {one:>3} of {len(outcomes)}  '
          f'({100 * (len(outcomes) - one) / len(outcomes):.0f}% correct)')
    print(f'\n  CPI, perfect predictor   {cpi_with_branches(base, 0):.2f}')
    print(f'  CPI, two-bit predictor   {cpi_with_branches(base, real):.2f}')
    print(f'  CPI, one-bit predictor   {cpi_with_branches(base, one):.2f}')
    print('\n  (branch penalty is a model constant of 2 cycles, not a chip number)')


if __name__ == '__main__':
    main()
