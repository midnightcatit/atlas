"""Pin each line, the idle cost, the total, and the ranking to known numbers, so the
cost model is checked and not asserted."""

from cost import CostModel


def model() -> CostModel:
    return CostModel(
        storage_gb=1000.0,
        storage_price=0.02,
        egress_gb=5000.0,
        egress_price=0.09,
        instances=4,
        hours=720.0,
        instance_price=0.20,
        utilization=0.4,
        requests=50_000_000,
        request_price=0.20,
    )


def test_the_lines():
    m = model()
    assert abs(m.storage() - 20.0) < 1e-9
    assert abs(m.egress() - 450.0) < 1e-9
    assert abs(m.compute() - 576.0) < 1e-9
    assert abs(m.requests_cost() - 10.0) < 1e-9


def test_idle_is_the_unused_share_of_compute():
    # 40 percent utilized means 60 percent of the compute line bought nothing.
    assert abs(model().idle() - 345.6) < 1e-9


def test_total_adds_the_lines():
    assert abs(model().total() - 1056.0) < 1e-9


def test_ranked_puts_compute_and_egress_on_top():
    ranked = model().ranked()
    assert ranked[0].name == 'compute'
    assert ranked[1].name == 'egress'
    assert ranked[-1].name == 'requests'


def test_waste_finds_egress_and_idle():
    waste = model().waste()
    assert waste[0].name == 'egress'
    assert abs(waste[0].cost - 450.0) < 1e-9
    assert abs(waste[1].cost - 345.6) < 1e-9


def test_the_what_if_removes_the_egress_line():
    assert abs(model().without_egress() - 606.0) < 1e-9
