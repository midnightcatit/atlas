"""Report a cellular round trip budget and a handover interruption, so the machinery
that dominates the latency is a table, not a claim."""

from cellular import Handover, interruption_us, lte_budget, nr_budget, propagation_us, round_trip_us


def main() -> None:
    print('round trip by distance (milliseconds)')
    print(f'  {"distance":>10}  {"LTE":>8}  {"5G NR":>8}  {"prop one-way":>14}')
    for km in (0.1, 1.0, 5.0, 20.0, 100.0):
        lte = round_trip_us(lte_budget(), km) / 1000.0
        nr = round_trip_us(nr_budget(), km) / 1000.0
        prop = propagation_us(km) / 1000.0
        print(f'  {km:>7.1f} km  {lte:>6.1f} ms  {nr:>6.1f} ms  {prop:>11.3f} ms')

    print('\nLTE budget by term (one kilometre)')
    b = lte_budget()
    for name, value in [('propagation', 2 * propagation_us(1.0)), ('device', b.device_us),
                        ('scheduling', b.scheduling_us), ('radio', b.radio_us),
                        ('transport', b.transport_us), ('core', b.core_us)]:
        print(f'  {name:<12} {value / 1000.0:>6.2f} ms')

    print('\nhandover interruption')
    h = Handover(measure_us=10_000, signalling_us=15_000, reconfig_us=5_000, rach_us=10_000)
    print(f'  measure {h.measure_us / 1000.0} ms, signalling {h.signalling_us / 1000.0} ms, '
          f'reconfig {h.reconfig_us / 1000.0} ms, random access {h.rach_us / 1000.0} ms')
    print(f'  total gap {interruption_us(h) / 1000.0} ms')


if __name__ == '__main__':
    main()
