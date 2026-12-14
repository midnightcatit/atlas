"""Pick a store per query shape and show why one store cannot serve every
question, so the choice is a number and not a preference."""

from store_choice import (
    BY_KEY,
    BY_RANGE,
    FREE_TEXT,
    JOIN,
    SCAN,
    SHAPES,
    Store,
    choose_store,
    choose_workload,
)

STORES = [
    Store('key-value', {BY_KEY: 800}),
    Store('relational', {BY_KEY: 1000, BY_RANGE: 2000, JOIN: 5000}),
    Store('document', {BY_KEY: 1500}),
    Store('warehouse', {SCAN: 1_000_000}),
    Store('search', {FREE_TEXT: 20_000}),
]


def main() -> None:
    print('cheapest store per query shape (illustrative costs in microseconds)')
    for shape in SHAPES:
        store = choose_store(STORES, shape)
        print(f'  {shape:<10} {store.name:<10} {store.cost_for(shape):>10,.0f} µs')

    print('\na product page asks four questions at once')
    choices = choose_workload(STORES, [BY_KEY, BY_RANGE, JOIN, FREE_TEXT])
    for shape, name in choices.items():
        print(f'  {shape:<10} -> {name}')
    print(f'  {len(set(choices.values()))} distinct stores, which is why one family does not fit all')


if __name__ == '__main__':
    main()
