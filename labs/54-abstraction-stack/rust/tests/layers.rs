use abstraction_stack::*;

#[test]
fn cost_of_a_known_layer() {
	assert_eq!(cost_of("gates"), 1);
	assert_eq!(cost_of("operating system"), 300);
	assert_eq!(cost_of("distributed system"), 2_000_000);
}

#[test]
fn hides_at_a_known_layer() {
	assert_eq!(hides_at("network stack"), "the wire");
	assert_eq!(hides_at("operating system"), "the hardware");
}

#[test]
fn path_cost_sums_the_crossings() {
	assert_eq!(path_cost(&["gates", "instruction set"]), 4);
	// An in-process call and a cross-region request, five orders of magnitude apart.
	assert_eq!(path_cost(&["instruction set", "library and runtime"]), 1_003);
	assert_eq!(path_cost(&["instruction set", "service and API"]), 500_003);
}

#[test]
fn the_biggest_leak_is_the_top_layer() {
	let path = ["instruction set", "caches and memory", "operating system", "network stack", "service and API"];
	assert_eq!(dominant_leak(&path), "service and API");
}

#[test]
fn layers_get_more_expensive_higher_up() {
	assert!(is_ordered());
}
