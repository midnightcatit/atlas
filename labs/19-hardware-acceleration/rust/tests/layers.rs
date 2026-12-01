//! Pin the batching model to values worked out by hand, and confirm the launch
//! is paid once per batch and never per item.

use hardware_acceleration::{
	batch_count, per_item_overhead_us, pipeline_latency_us, throughput, total_time_us,
};

#[test]
fn batch_count_rounds_up() {
	assert_eq!(batch_count(0, 8), 0);
	assert_eq!(batch_count(1, 8), 1);
	assert_eq!(batch_count(8, 8), 1);
	assert_eq!(batch_count(9, 8), 2);
	assert_eq!(batch_count(64, 8), 8);
}

#[test]
fn total_time_is_launch_per_batch_plus_per_item() {
	// 20 items in batches of 8 is 3 batches; 3 launches plus 20 item costs.
	let t = total_time_us(20, 8, 5.0, 0.05);
	let expected = 3.0 * 5.0 + 20.0 * 0.05;
	assert!((t - expected).abs() < 1e-9, "got {t}, expected {expected}");
}

#[test]
fn the_launch_is_paid_once_per_batch_not_per_item() {
	// One batch of 32 pays one launch; 32 batches of 1 pay 32 launches.
	let batched = total_time_us(32, 32, 5.0, 0.0);
	let single = total_time_us(32, 1, 5.0, 0.0);
	assert!((batched - 5.0).abs() < 1e-9);
	assert!((single - 160.0).abs() < 1e-9);
}

#[test]
fn per_item_overhead_falls_as_the_batch_grows() {
	let small = per_item_overhead_us(1, 5.0);
	let large = per_item_overhead_us(64, 5.0);
	assert!(large < small);
	assert!((large - 5.0 / 64.0).abs() < 1e-9);
}

#[test]
fn throughput_rises_with_a_larger_batch() {
	let n = 4096;
	let small = throughput(n, total_time_us(n, 1, 5.0, 0.05));
	let large = throughput(n, total_time_us(n, 256, 5.0, 0.05));
	assert!(large > small, "throughput should rise with the batch");
}

#[test]
fn a_pipeline_latency_is_the_sum_of_its_stages() {
	let stages = [0.05, 0.08, 0.12, 0.03];
	let total = pipeline_latency_us(&stages);
	assert!((total - 0.28).abs() < 1e-9);
}
