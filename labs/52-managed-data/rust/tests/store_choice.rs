//! Pin the store choices to values worked out by hand, so the chooser is checked
//! and not just printed.

use managed_data::{
	choose_store, choose_workload, Store, BY_KEY, BY_RANGE, FREE_TEXT, JOIN, SCAN,
};

fn stores() -> Vec<Store> {
	vec![
		Store { name: "key-value", costs: vec![(BY_KEY, 800.0)] },
		Store { name: "relational", costs: vec![(BY_KEY, 1000.0), (BY_RANGE, 2000.0), (JOIN, 5000.0)] },
		Store { name: "document", costs: vec![(BY_KEY, 1500.0)] },
		Store { name: "warehouse", costs: vec![(SCAN, 1_000_000.0)] },
		Store { name: "search", costs: vec![(FREE_TEXT, 20_000.0)] },
	]
}

#[test]
fn by_key_goes_to_the_key_value_store() {
	let s = stores();
	assert_eq!(choose_store(&s, BY_KEY).unwrap().name, "key-value");
}

#[test]
fn a_join_goes_to_the_relational_store() {
	let s = stores();
	assert_eq!(choose_store(&s, JOIN).unwrap().name, "relational");
}

#[test]
fn a_scan_goes_to_the_warehouse() {
	let s = stores();
	assert_eq!(choose_store(&s, SCAN).unwrap().name, "warehouse");
}

#[test]
fn free_text_goes_to_the_search_index() {
	let s = stores();
	assert_eq!(choose_store(&s, FREE_TEXT).unwrap().name, "search");
}

#[test]
fn a_mixed_workload_needs_several_families() {
	let s = stores();
	let choices = choose_workload(&s, &[BY_KEY, BY_RANGE, JOIN, SCAN, FREE_TEXT]);
	assert_eq!(
		choices,
		vec![
			(BY_KEY, "key-value"),
			(BY_RANGE, "relational"),
			(JOIN, "relational"),
			(SCAN, "warehouse"),
			(FREE_TEXT, "search"),
		]
	);
}
