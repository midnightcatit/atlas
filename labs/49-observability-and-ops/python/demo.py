"""Print the golden signals and the alert decision for two windows, so the multi-window
rule is visible as two numbers and a yes or no."""

from signals import Sample, burn_rate, error_budget, multi_window_alert, summarize

TARGET = 0.999  # three nines


def main() -> None:
    total = 100_000
    print(f'SLO target {TARGET:.3%}, window of {total} requests')
    print(f'  allowed failures: {error_budget(TARGET, total):.0f}')

    samples = [Sample(20.0 + (i % 30), ok=True) for i in range(1000)]
    for i in range(3):
        samples[i] = Sample(400.0, ok=False)
    s = summarize(samples, window_s=10.0, queue_depth=6.0, capacity=10.0)
    print('\ngolden signals for one 10 s window of 1000 requests:')
    print(f'  traffic:    {s.traffic_per_s:.0f} req/s')
    print(f'  errors:     {s.error_rate:.2%}')
    print(f'  latency:    p50 {s.p50:.0f} ms, p99 {s.p99:.0f} ms')
    print(f'  saturation: {s.saturation:.0%} of the queue')

    print('\nmulti-window alert (threshold 2x):')
    for long_bad, short_bad in [(4, 4), (8, 1), (1, 5), (50, 60)]:
        long_rate = burn_rate(long_bad, 1000, TARGET)
        short_rate = burn_rate(short_bad, 200, TARGET)
        fire = multi_window_alert(long_rate, short_rate)
        print(
            f'  long {long_rate:4.1f}x, short {short_rate:5.1f}x -> {"PAGE" if fire else "quiet"}'
        )


if __name__ == '__main__':
    main()
