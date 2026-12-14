use the_numbers::*;

#[test]
fn path_latency_sums_the_rungs() {
	assert_eq!(path_latency(&["l1"]), 1);
	assert_eq!(path_latency(&["l1", "dram"]), 101);
	assert_eq!(path_latency(&["dram", "dc_rtt"]), 500_100);
	assert_eq!(path_latency(&["l1", "l2", "l3"]), 20);
}

#[test]
fn percentile_nearest_rank() {
	let s: Vec<f64> = (1..=100).map(|i| i as f64).collect();
	assert_eq!(percentile(&s, 0.5), 51.0);
	assert_eq!(percentile(&s, 0.99), 100.0);
	assert_eq!(percentile(&s, 0.0), 1.0);
	assert_eq!(percentile(&s, 1.0), 100.0);
}

#[test]
fn littles_law_holds() {
	assert_eq!(littles_law(1000.0, 0.05), 50.0);
}

#[test]
fn queue_wait_grows_non_linearly() {
	assert_eq!(queue_wait(1.0, 0.0), 0.0);
	assert!((queue_wait(1.0, 0.5) - 1.0).abs() < 1e-9);
	assert!((queue_wait(1.0, 0.9) - 9.0).abs() < 1e-9);
	assert!(queue_wait(1.0, 0.99) > 10.0 * queue_wait(1.0, 0.9));
}

#[test]
fn rungs_are_ordered() {
	let ordered: Vec<u64> = ["l1", "l2", "l3", "dram", "ssd", "dc_rtt", "wan_rtt"]
		.iter()
		.map(|s| rung(s))
		.collect();
	let mut sorted = ordered.clone();
	sorted.sort_unstable();
	assert_eq!(ordered, sorted);
}
