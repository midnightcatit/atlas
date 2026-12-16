//! Lab 56: the master pipeline. A budget from a bit to a distributed request.

/// Each stage: a name, the illustrative nanoseconds it adds, and what it hides.
/// The order is the line from a bit to a request, not a sort by cost.
pub const STAGES: &[(&str, u64, &str)] = &[
	("bit", 1, "the analog world"),
	("gate", 1, "the bit"),
	("register", 1, "the gate"),
	("instruction", 2, "the register"),
	("cache", 1, "DRAM"),
	("dram", 100, "storage"),
	("syscall", 300, "the kernel"),
	("device", 100_000, "persistent storage"),
	("nic", 5_000, "the wire"),
	("packet", 50_000, "the frames"),
	("tcp", 100_000, "the packets"),
	("service", 1_000_000, "the network"),
	("database", 2_000_000, "the disk"),
	("replication", 50_000_000, "many machines"),
	("consensus", 100_000_000, "disagreement"),
];

/// The nanoseconds one crossing of `stage` adds.
pub fn cost_of(stage: &str) -> u64 {
	STAGES
		.iter()
		.find(|(n, _, _)| *n == stage)
		.map(|(_, c, _)| *c)
		.unwrap_or_else(|| panic!("unknown stage: {stage}"))
}

/// What the stage at `name` hides.
pub fn hides_at(name: &str) -> &'static str {
	STAGES
		.iter()
		.find(|(n, _, _)| *n == name)
		.map(|(_, _, h)| *h)
		.unwrap_or_else(|| panic!("unknown stage: {name}"))
}

/// Sum the cost of a path given as stage names.
pub fn path_budget(stages: &[&str]) -> u64 {
	stages.iter().map(|s| cost_of(s)).sum()
}

/// The stage in a path that costs the most: the bottleneck to remove first.
pub fn bottleneck<'a>(stages: &[&'a str]) -> &'a str {
	stages
		.iter()
		.copied()
		.max_by_key(|s| cost_of(s))
		.expect("empty path")
}

/// The whole line, a bit to a request.
pub fn request_total() -> u64 {
	STAGES.iter().map(|(_, c, _)| *c).sum()
}

/// Operations per second a pipeline allows, set by its slowest stage.
pub fn throughput_per_sec(stages: &[&str]) -> f64 {
	let slowest = stages.iter().map(|s| cost_of(s)).max().expect("empty path");
	1e9 / slowest as f64
}

/// The stage names in pipeline order, from a bit to a request.
pub fn stage_order() -> Vec<&'static str> {
	STAGES.iter().map(|(n, _, _)| *n).collect()
}
