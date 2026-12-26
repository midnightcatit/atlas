"""Print the measured growth so the predicted classes are visible."""

from complexity import growth_report


def main() -> None:
    print('comparisons at n and 2n, and the ratio:')
    print(f'  {"routine":16} {"n":>10} {"2n":>10} {"ratio":>7}')
    for name, c1, c2, ratio in growth_report():
        print(f'  {name:16} {c1:>10} {c2:>10} {ratio:>7.2f}')
    print('\nlinear ~2, binary ~+1, quadratic ~4, n log n ~2 plus a little')


if __name__ == '__main__':
    main()
