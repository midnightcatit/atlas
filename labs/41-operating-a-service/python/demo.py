"""Print the SLO arithmetic and the four golden signals for a small window, so the
budget and the burn rate are numbers on a screen and not a paragraph."""

from slo import burn_rate, budget_remaining, percentile, should_alert, summarize


def main() -> None:
    total = 1000
    bad = 4
    slo = 0.99

    print(f'window of {total} requests, {bad} failed, SLO {slo:.2%}')
    print(f'  allowed failures:      {budget_remaining(total, 0, slo):.0f}')
    print(f'  remaining budget:      {budget_remaining(total, bad, slo):.0f}')
    print(f'  burn rate:             {burn_rate(bad, total, slo):.2f}')
    print(f'  alert at rate >= 2.0:  {should_alert(burn_rate(bad, total, slo))}')

    hot = burn_rate(40, total, slo)
    print(f'\na spike to 40 failures: burn rate {hot:.2f}, alert {should_alert(hot)}')

    latencies = [float(i) for i in range(1, 101)]
    signals = summarize(latencies, errors=1, window_s=10.0, queue_depth=5.0, capacity=10.0)
    print('\ngolden signals for one window:')
    print(f'  traffic:    {signals.traffic_per_s:.1f} req/s')
    print(f'  errors:     {signals.error_rate:.2%}')
    print(f'  latency:    p50 = {signals.p50:.0f}, p99 = {signals.p99:.0f}')
    print(f'  saturation: {signals.saturation:.0%} of the queue')
    print(f'  p99 over a larger sample: {percentile([float(i) for i in range(1, 1001)], 99):.0f}')


if __name__ == '__main__':
    main()
