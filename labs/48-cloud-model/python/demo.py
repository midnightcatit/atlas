"""Show the availability of a service as zones are added, and the round trip
across a few distances, so the trade-off is a number and not a claim."""

from availability import (
    availability_correlated,
    availability_independent,
    downtime_minutes_per_year,
    round_trip_ms,
)


def main() -> None:
    print('availability by number of independent zones, 99.9% per zone')
    for zones in (1, 2, 3):
        a = availability_independent(0.999, zones)
        print(f'  {zones} zone(s)  availability {a:.6f}  downtime {downtime_minutes_per_year(a):8.2f} min/yr')

    print('\nthe same three zones, with a shared failure of 0.1% that takes all at once')
    ind = availability_independent(0.999, 3)
    cor = availability_correlated(0.999, 3, 0.001)
    print(f'  independent {ind:.6f}   correlated {cor:.6f}   the shared event is the floor')

    print('\nround-trip floor across a distance, speed of light in fibre')
    for km, label in ((5, 'same metro'), (1500, 'cross-country'), (9000, 'cross-ocean')):
        print(f'  {label:<14} {km:>5} km   {round_trip_ms(km):6.1f} ms')


if __name__ == '__main__':
    main()
