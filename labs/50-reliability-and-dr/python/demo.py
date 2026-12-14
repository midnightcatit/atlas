"""Compare a few failover strategies by RPO and RTO, and show the availability of a
chain against the availability of redundant copies."""

from dr import Strategy, annual_downtime_minutes, availability_parallel, availability_series


def fmt(minutes: float) -> str:
    if minutes < 60:
        return f'{minutes:.0f} min'
    return f'{minutes / 60:.1f} h'


def main() -> None:
    strategies = [
        Strategy('nightly backup, cold standby', 1440, 5, 30, 10, replication_lag_min=None),
        Strategy('hourly backup, warm standby', 60, 2, 5, 5, replication_lag_min=None),
        Strategy('async replica, warm standby', 60, 1, 2, 3, replication_lag_min=30),
        Strategy('sync replica, hot standby', 60, 0.5, 0.5, 1, replication_lag_min=0),
    ]
    print(f'{"strategy":<34}{"RPO":>10}{"RTO":>10}')
    for s in strategies:
        print(f'{s.name:<34}{fmt(s.rpo()):>10}{fmt(s.rto()):>10}')

    print('\navailability of a request through five 99.9% components in series:')
    print(f'  {availability_series([0.999] * 5):.6f}  ->  {annual_downtime_minutes(availability_series([0.999] * 5)):.0f} min/yr')
    print('the same service with two redundant copies of each:')
    two = [availability_parallel([0.999, 0.999])] * 5
    print(f'  {availability_series(two):.6f}  ->  {annual_downtime_minutes(availability_series(two)):.0f} min/yr')


if __name__ == '__main__':
    main()
