//! Lab 19: a batching model for an accelerator and a pipeline stage model.
//!
//! An accelerator pays a fixed launch cost once per batch and a small per-item
//! cost, so the fixed overhead is shared across the batch and the per-item
//! overhead falls as the batch grows. A hardware pipeline instead pays a fixed
//! per-stage latency for every item, which is what makes its latency
//! deterministic.

/// How many fixed-size batches a stream of `items` needs. Zero items is zero
/// batches.
pub fn batch_count(items: usize, batch_size: usize) -> usize {
	assert!(batch_size > 0, "batch size must be positive");
	(items + batch_size - 1) / batch_size
}

/// Total time in microseconds for `items` served in batches of `batch_size`,
/// with `launch_us` paid once per batch and `per_item_us` per item.
pub fn total_time_us(items: usize, batch_size: usize, launch_us: f64, per_item_us: f64) -> f64 {
	batch_count(items, batch_size) as f64 * launch_us + items as f64 * per_item_us
}

/// Items per microsecond over a total time. Zero when the time is zero.
pub fn throughput(items: usize, total_time_us: f64) -> f64 {
	if total_time_us == 0.0 {
		0.0
	} else {
		items as f64 / total_time_us
	}
}

/// The launch cost each item carries in a batch of this size.
pub fn per_item_overhead_us(batch_size: usize, launch_us: f64) -> f64 {
	assert!(batch_size > 0, "batch size must be positive");
	launch_us / batch_size as f64
}

/// The fixed latency of a pipeline, the sum of its stage latencies.
pub fn pipeline_latency_us(stages: &[f64]) -> f64 {
	stages.iter().sum()
}
