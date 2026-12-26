"""Size the URL shortener from the module, the third step of the method."""

from estimate import peak_qps, qps, read_to_write, servers_for, storage_bytes

TB = 1e12


def main() -> None:
    dau = 50_000_000
    actions = 3

    avg = qps(dau, actions)
    peak = peak_qps(avg, 2.5)
    print("Traffic")
    print(f"  {dau:,} daily users, {actions} actions each  ->  {avg:,.0f} q/s average")
    print(f"  with a 2.5x peak                            ->  {peak:,.0f} q/s peak")

    writes_per_day = 40_000_000
    print("\nRead to write")
    print(f"  {read_to_write(writes_per_day * 100, writes_per_day):,.0f} reads per write, so a cache pays")

    print("\nStorage")
    for years in (1, 5, 10):
        tb = storage_bytes(writes_per_day, 500, years) / TB
        print(f"  {writes_per_day:,} links/day, 500 B each, {years:>2} yr  ->  {tb:,.1f} TB")

    print("\nServers")
    print(f"  peak {peak:,.0f} q/s at 2,000 q/s per server  ->  {servers_for(peak, 2000)} servers")


if __name__ == "__main__":
    main()
