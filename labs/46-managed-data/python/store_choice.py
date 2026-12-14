"""Lab 46: a store-selection decision function.

Each store answers some query shapes cheaply and the others not at all, and the
shape of the query is a fact about the feature, not a preference. A chooser that
knows each store's cost per shape picks the cheapest store that can answer, so
the family is a computed answer and a mixed workload shows why one store cannot
serve every question.
"""

from __future__ import annotations

from dataclasses import dataclass, field

# The query shapes, named as a feature would describe them.
BY_KEY = 'by_key'
BY_RANGE = 'by_range'
JOIN = 'join'
SCAN = 'scan'
FREE_TEXT = 'free_text'

SHAPES = (BY_KEY, BY_RANGE, JOIN, SCAN, FREE_TEXT)


@dataclass(frozen=True)
class Store:
    """A store family and the cost in microseconds it answers each shape for.

    A shape absent from ``costs`` is one the store cannot answer.
    """

    name: str
    costs: dict[str, float] = field(default_factory=dict)

    def cost_for(self, shape: str) -> float | None:
        """The cost to answer a shape, or None when the store cannot."""
        return self.costs.get(shape)


def choose_store(stores: list[Store], shape: str) -> Store:
    """The cheapest store that can answer the shape.

    Raises when no store can answer it, which is the case where you need to add
    a family rather than pick among the ones you have.
    """
    capable = [(s.cost_for(shape), s) for s in stores if s.cost_for(shape) is not None]
    if not capable:
        raise ValueError(f'no store can answer the shape {shape!r}')
    return min(capable, key=lambda pair: pair[0])[1]


def choose_workload(stores: list[Store], shapes: list[str]) -> dict[str, str]:
    """Pick a store for each shape in a mixed workload.

    The result maps each shape to a store name, and the distinct set of names is
    how many families the workload actually needs.
    """
    return {shape: choose_store(stores, shape).name for shape in shapes}
