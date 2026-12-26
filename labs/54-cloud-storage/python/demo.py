"""Show the nines that redundancy buys, and the tier that fits an access pattern,
so both are numbers and not claims."""

from storage import Tier, cheapest_tier, durability_nines

HOT = Tier('hot', storage_per_gb_year=0.28, retrieval_per_gb=0.0)
COOL = Tier('cool', storage_per_gb_year=0.12, retrieval_per_gb=0.01, min_duration_days=30)
ARCHIVE = Tier('archive', storage_per_gb_year=0.012, retrieval_per_gb=0.1, min_duration_days=180)
TIERS = [HOT, COOL, ARCHIVE]


def main() -> None:
    print('nines of durability against independent copies (1% loss per copy a year)')
    for copies in (1, 2, 3, 4, 6):
        print(f'  {copies} copies   {durability_nines(copies, 0.01):5.1f} nines')

    print('\ncheapest tier by reads per GB a year')
    for reads in (0.1, 0.5, 2, 5, 20):
        tier = cheapest_tier(TIERS, 1.0, reads)
        print(f'  {reads:>5} reads/yr   {tier.name:<8} ${tier.annual_cost(1.0, reads):.3f}/GB/yr')

    print('\nthe minimum duration trap: 1 GB stored for 10 days')
    for tier in (COOL, ARCHIVE):
        print(f'  {tier.name:<8} billed for {tier.early_delete_cost(1.0, 10) / tier.storage_per_gb_year * 365:.0f} days')


if __name__ == '__main__':
    main()
