//! Pin the query results to rows worked out by hand, and the index cost to the
//! comparisons it actually spends, so the plan choice is checked and not asserted.

use db::{execute, index_helps, Column, Plan, Row, SortedIndex, Table};

fn sample() -> Table {
	Table::new(vec![
		Row::new(1, "ada", 30),
		Row::new(2, "bob", 25),
		Row::new(3, "cy", 30),
		Row::new(4, "dee", 41),
		Row::new(5, "eve", 30),
	])
}

fn large() -> Table {
	Table::new((0..1000u32).map(|i| Row::new(i, "x", i % 50)).collect())
}

#[test]
fn a_scan_returns_the_matching_rows() {
	let t = sample();
	assert_eq!(t.scan_eq(Column::Age, 30), (vec![0, 2, 4], 5));
	assert_eq!(t.scan_eq(Column::Id, 3), (vec![2], 5));
	assert_eq!(t.scan_eq(Column::Age, 99), (Vec::new(), 5));
}

#[test]
fn the_index_orders_rows_by_key() {
	let t = sample();
	let idx = SortedIndex::build(&t, Column::Age);
	// Ages are 30, 25, 30, 41, 30, so by age the order is rows 1, 0, 2, 4, 3.
	assert_eq!(idx.order(), &[1, 0, 2, 4, 3]);
}

#[test]
fn the_index_returns_the_same_rows_as_the_scan() {
	let t = sample();
	let idx = SortedIndex::build(&t, Column::Age);
	for value in [25u32, 30, 41, 99] {
		let (scan, _) = t.scan_eq(Column::Age, value);
		let (lookup, _) = idx.lookup(&t, value);
		assert_eq!(lookup, scan, "value {value}");
	}
}

#[test]
fn the_index_touches_fewer_rows_on_a_large_table() {
	let t = large();
	let idx = SortedIndex::build(&t, Column::Age);
	let (scan_hits, scan_cmp) = t.scan_eq(Column::Age, 7);
	let (idx_hits, idx_cmp) = idx.lookup(&t, 7);
	assert_eq!(idx_hits, scan_hits);
	assert_eq!(scan_cmp, 1000);
	assert!(idx_cmp < scan_cmp, "index spent {idx_cmp}, scan spent {scan_cmp}");
}

#[test]
fn the_planner_uses_the_index_when_it_is_selective() {
	assert!(index_helps(1000, 20));
	assert!(!index_helps(5, 3));

	let t = sample();
	let idx = SortedIndex::build(&t, Column::Age);
	// Three matches out of five rows is not selective, so scan.
	let (plan, hits, _) = execute(&t, &idx, 30, 3);
	assert_eq!(plan, Plan::SeqScan);
	assert_eq!(hits, vec![0, 2, 4]);

	let big = large();
	let bidx = SortedIndex::build(&big, Column::Age);
	// Twenty matches out of a thousand is selective, so use the index.
	let (plan, _, comparisons) = execute(&big, &bidx, 7, 20);
	assert_eq!(plan, Plan::IndexScan);
	assert!(comparisons < 1000);
}
