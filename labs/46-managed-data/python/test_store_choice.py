"""Pin the store choices to values worked out by hand, so the chooser is checked
and not just printed."""

from store_choice import (
    BY_KEY,
    BY_RANGE,
    FREE_TEXT,
    JOIN,
    SCAN,
    Store,
    choose_store,
    choose_workload,
)

KV = Store('key-value', {BY_KEY: 800})
RELATIONAL = Store('relational', {BY_KEY: 1000, BY_RANGE: 2000, JOIN: 5000})
DOCUMENT = Store('document', {BY_KEY: 1500})
WAREHOUSE = Store('warehouse', {SCAN: 1_000_000})
SEARCH = Store('search', {FREE_TEXT: 20_000})
STORES = [KV, RELATIONAL, DOCUMENT, WAREHOUSE, SEARCH]


def test_by_key_goes_to_the_key_value_store():
    assert choose_store(STORES, BY_KEY).name == 'key-value'


def test_a_join_goes_to_the_relational_store():
    assert choose_store(STORES, JOIN).name == 'relational'


def test_a_scan_goes_to_the_warehouse():
    assert choose_store(STORES, SCAN).name == 'warehouse'


def test_free_text_goes_to_the_search_index():
    assert choose_store(STORES, FREE_TEXT).name == 'search'


def test_a_mixed_workload_needs_several_families():
    choices = choose_workload(STORES, [BY_KEY, BY_RANGE, JOIN, SCAN, FREE_TEXT])
    assert choices == {
        BY_KEY: 'key-value',
        BY_RANGE: 'relational',
        JOIN: 'relational',
        SCAN: 'warehouse',
        FREE_TEXT: 'search',
    }
    assert len(set(choices.values())) == 4
