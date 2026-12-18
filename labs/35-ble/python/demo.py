"""Report the latency and goodput of a BLE link as the connection interval changes,
so the schedule's trade is a table, not a claim."""

from ble import DLE_PAYLOAD, latency_us, packets_per_event, throughput_kbps, valid_interval


def main() -> None:
    print('BLE link at data length extension (251 bytes), 1M and 2M')
    print(f'  {"interval":>10}  {"latency":>8}  {"pkts 1M":>8}  {"kbit/s 1M":>10}  {"pkts 2M":>8}  {"kbit/s 2M":>10}')
    for ms in (7.5, 15, 30, 50, 100, 400):
        us = int(ms * 1000)
        lat = latency_us(us, 0) / 1000.0
        p1 = packets_per_event(DLE_PAYLOAD, us, 1.0)
        t1 = throughput_kbps(DLE_PAYLOAD, us, 1.0)
        p2 = packets_per_event(DLE_PAYLOAD, us, 2.0)
        t2 = throughput_kbps(DLE_PAYLOAD, us, 2.0)
        print(f'  {ms:>7.1f} ms  {lat:>6.1f} ms  {p1:>8}  {t1:>10.1f}  {p2:>8}  {t2:>10.1f}')

    print('\nslave latency (interval 30 ms) adds that many intervals of delay')
    for sl in (0, 1, 3, 7):
        print(f'  slave latency {sl}: {latency_us(30_000, sl) / 1000.0:.1f} ms')

    print('\ninterval legality')
    for us in (7_500, 7_501, 1_000, 4_000_000, 4_100_000):
        print(f'  {us:>9} us  valid={valid_interval(us)}')


if __name__ == '__main__':
    main()
