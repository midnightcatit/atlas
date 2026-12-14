use master_pipeline::*;

#[test]
fn cost_of_a_known_stage() {
	assert_eq!(cost_of("bit"), 1);
	assert_eq!(cost_of("dram"), 100);
	assert_eq!(cost_of("consensus"), 100_000_000);
}

#[test]
fn hides_at_a_known_stage() {
	assert_eq!(hides_at("syscall"), "the kernel");
	assert_eq!(hides_at("replication"), "many machines");
}

#[test]
fn path_budget_sums_the_stages() {
	assert_eq!(path_budget(&["bit", "gate", "register"]), 3);
	// A short machine-only path against a path that reaches the fleet.
	assert_eq!(path_budget(&["bit", "gate", "register", "instruction"]), 5);
}

#[test]
fn request_total_is_the_whole_line() {
	let sum: u64 = STAGES.iter().map(|(_, c, _)| *c).sum();
	assert_eq!(request_total(), sum);
}

#[test]
fn the_bottleneck_is_the_slowest_stage() {
	let full = stage_order();
	assert_eq!(bottleneck(&full), "consensus");
	// Throughput is set by the slowest stage: 1e9 ns / 1e8 ns is ten per second.
	assert_eq!(throughput_per_sec(&full), 10.0);
}
