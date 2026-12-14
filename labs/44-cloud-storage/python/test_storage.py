"""Pin the durability arithmetic and the tier cost to values worked out by hand,
so both are checked and not just printed."""

from storage import Tier, cheapest_tier, durability_nines, loss_probability

HOT = Tier('hot', storage_per_gb_year=0.28, retrieval_per_gb=0.0)
COOL = Tier('cool', storage_per_gb_year=0.12, retrieval_per_gb=0.01, min_duration_days=30)
ARCHIVE = Tier('archive', storage_per_gb_year=0.012, retrieval_per_gb=0.1, min_duration_days=180)


def test_one_copy_is_two_nines_at_one_percent():
    assert abs(durability_nines(1, 0.01) - 2.0) < 1e-9


def test_copies_add_nines():
    assert abs(durability_nines(6, 0.01) - 12.0) < 1e-9


def test_two_copies_square_the_loss():
    assert abs(loss_probability(2, 0.01) - 1e-4) < 1e-15


def test_annual_cost_is_storage_plus_retrieval():
    assert abs(COOL.annual_cost(1.0, 10) - 0.22) < 1e-9
    assert abs(ARCHIVE.annual_cost(1.0, 10) - 1.012) < 1e-9


def test_cheapest_tier_follows_the_read_frequency():
    assert cheapest_tier([HOT, COOL, ARCHIVE], 1.0, 0.5).name == 'archive'
    assert cheapest_tier([HOT, COOL, ARCHIVE], 1.0, 2.0).name == 'cool'
    assert cheapest_tier([HOT, COOL, ARCHIVE], 1.0, 20.0).name == 'hot'


def test_deleting_early_pays_the_minimum_duration():
    # 10 days stored in a 30-day minimum tier is billed as the full 30 days.
    assert abs(COOL.early_delete_cost(1.0, 10) - 0.12 * 30 / 365) < 1e-12
