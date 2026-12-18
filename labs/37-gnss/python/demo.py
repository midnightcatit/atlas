"""Solve a synthetic GPS fix from pseudo-ranges and show the clock bias falling out
with the position, so the measurement is something you ran."""

from gnss import pseudoranges, solve

SAT_COORDS = [
    (20_200_000.0, 0.0, 0.0),
    (0.0, 20_200_000.0, 0.0),
    (0.0, 0.0, 20_200_000.0),
    (-20_200_000.0, 0.0, 0.0),
    (0.0, -20_200_000.0, 0.0),
    (14_000_000.0, 14_000_000.0, 5_000_000.0),
]


def main() -> None:
    truth = [6_378_000.0, 1_200_000.0, 400_000.0, 250.0]
    measured = pseudoranges(truth, SAT_COORDS)
    fix = solve(measured, SAT_COORDS)

    print('true position (metres)   ', [f'{v:.1f}' for v in truth[:3]])
    print('solved position (metres) ', [f'{v:.1f}' for v in fix[:3]])
    error = sum((fix[i] - truth[i]) ** 2 for i in range(3)) ** 0.5
    print(f'position error           {error:.4f} m')
    print(f'true clock bias          {truth[3]:.1f} m  ({truth[3] / 299_792_458.0 * 1e9:.0f} ns)')
    print(f'solved clock bias        {fix[3]:.1f} m')

    print('\nsensitivity: a one nanosecond timing error is about 0.3 m')
    for ns in (1, 10, 100):
        print(f'  {ns:>3} ns  ->  {ns * 1e-9 * 299_792_458.0:>6.2f} m')

    print('\nfewer than four satellites')
    try:
        solve(pseudoranges(truth, SAT_COORDS[:3]), SAT_COORDS[:3])
    except ValueError as e:
        print(f'  rejected: {e}')


if __name__ == '__main__':
    main()
