"""Show where the cheapest compute shape changes, and how a cold start depends on
the traffic pattern, so both are numbers and not claims."""

from compute_cost import (
    Shape,
    avg_latency_ms,
    cold_fraction_from_gap,
    crossover_requests,
)

SERVERLESS = Shape('serverless', idle_per_month=0.0, per_request=3e-7)
CONTAINER = Shape('container', idle_per_month=20.0, per_request=1e-7)
VM = Shape('vm', idle_per_month=35.0, per_request=0.0)


def main() -> None:
    print('monthly cost by shape (illustrative per-request rates)')
    for requests in (10_000_000, 100_000_000, 300_000_000):
        print(
            f'  {requests:>12,} req/mo   '
            f'serverless ${SERVERLESS.monthly_cost(requests):7.2f}   '
            f'container ${CONTAINER.monthly_cost(requests):7.2f}   '
            f'vm ${VM.monthly_cost(requests):7.2f}'
        )

    print('\nwhere the cheapest shape flips')
    print(f'  container vs serverless at {crossover_requests(CONTAINER, SERVERLESS):>13,.0f} req/mo')
    print(f'  vm vs container at        {crossover_requests(VM, CONTAINER):>13,.0f} req/mo')

    print('\ncold-start share and average latency (300 ms cold, 1 ms warm, 5 min keep-alive)')
    for rate, label in ((0.2, 'one request every 5 min'), (5, '5 a minute'), (60, '1 a second')):
        frac = cold_fraction_from_gap(rate, 5)
        print(f'  {label:<24} cold share {frac:7.4f}   avg {avg_latency_ms(300, 1, frac):7.2f} ms')


if __name__ == '__main__':
    main()
