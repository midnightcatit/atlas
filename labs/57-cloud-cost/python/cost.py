"""Lab 51: a cost model that finds the egress and idle spend.

A cloud bill is a set of lines, each a price times a quantity, and two lines go wrong
most often. Egress is charged by the byte out and is easy to under-estimate. Idle is
capacity paid for and not used, and it never appears as its own line on the bill. This
module builds the bill from a few inputs, ranks the lines, isolates the waste, and
answers a what-if about one change, such as moving to a store with no egress charge.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass
class LineItem:
    name: str
    cost: float


@dataclass
class CostModel:
    storage_gb: float
    storage_price: float  # per GB-month
    egress_gb: float
    egress_price: float  # per GB
    instances: int
    hours: float
    instance_price: float  # per instance-hour
    utilization: float  # 0..1
    requests: int
    request_price: float  # per million

    def compute(self) -> float:
        return self.instances * self.hours * self.instance_price

    def storage(self) -> float:
        return self.storage_gb * self.storage_price

    def egress(self) -> float:
        return self.egress_gb * self.egress_price

    def requests_cost(self) -> float:
        return self.requests / 1_000_000 * self.request_price

    def idle(self) -> float:
        """The share of the compute line spent on capacity that was not used."""
        return self.compute() * (1.0 - self.utilization)

    def total(self) -> float:
        return self.compute() + self.storage() + self.egress() + self.requests_cost()

    def lines(self) -> list[LineItem]:
        return [
            LineItem('egress', self.egress()),
            LineItem('compute', self.compute()),
            LineItem('storage', self.storage()),
            LineItem('requests', self.requests_cost()),
        ]

    def ranked(self) -> list[LineItem]:
        """The billed lines, largest first, so the surprise is not a surprise."""
        return sorted(self.lines(), key=lambda li: li.cost, reverse=True)

    def waste(self) -> list[LineItem]:
        """The two invisible costs: egress and the idle share of compute."""
        items = [LineItem('egress', self.egress()), LineItem('idle', self.idle())]
        return sorted(items, key=lambda li: li.cost, reverse=True)

    def without_egress(self) -> float:
        """The total if egress were free, as on a zero-egress store."""
        return self.total() - self.egress()
