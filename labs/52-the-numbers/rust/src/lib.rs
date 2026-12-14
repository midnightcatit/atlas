//! Lab 52: the numbers. A latency model, percentiles, and Little's law.

/// Order-of-magnitude latencies in nanoseconds. Illustrative, not a datasheet.
pub fn rung(name: &str) -> u64 {
	match name {
		"l1" => 1,
		"l2" => 4,
		"l3" => 15,
		"dram" => 100,
		"ssd" => 100_000,
		"dc_rtt" => 500_000,
		"wan_rtt" => 150_000_000,
		_ => panic!("unknown rung: {name}"),
	}
}

/// Sum the latency of a path given as rung names.
pub fn path_latency(steps: &[&str]) -> u64 {
	steps.iter().map(|s| rung(s)).sum()
}

/// The p-th percentile (0..1) of a sample, nearest-rank.
pub fn percentile(sample: &[f64], p: f64) -> f64 {
	assert!(!sample.is_empty(), "empty sample");
	let mut ordered = sample.to_vec();
	ordered.sort_by(|a, b| a.partial_cmp(b).unwrap());
	let idx = (p * ordered.len() as f64).floor() as isize;
	let idx = idx.clamp(0, ordered.len() as isize - 1) as usize;
	ordered[idx]
}

/// Little's law: items in the system = arrival rate x time in the system.
pub fn littles_law(rate_per_sec: f64, time_in_system_sec: f64) -> f64 {
	rate_per_sec * time_in_system_sec
}

/// M/M/1 expected wait, for the shape of the curve as utilization nears 1.
pub fn queue_wait(service_sec: f64, utilization: f64) -> f64 {
	assert!((0.0..1.0).contains(&utilization), "utilization must be in [0, 1)");
	service_sec * utilization / (1.0 - utilization)
}
