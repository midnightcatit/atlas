//! Pin the stride model to counts worked out by hand, the padding to a cache line,
//! and the percentile helper to a known sample.

use benchkit::{
	hammer_sharded, lines_per_access, lines_touched, stride_sweep, summarize, PaddedAtomic,
	ShardedCounter, CACHE_LINE,
};
use std::sync::Arc;

#[test]
fn a_sequential_walk_rides_the_line_for_free() {
	// 32 elements, 8 per line, so the walk covers 4 lines in 32 accesses.
	assert_eq!(lines_touched(1, 32, 8), 4);
	assert!((lines_per_access(1, 32, 8) - 0.125).abs() < 1e-12);
}

#[test]
fn a_stride_at_the_line_size_touches_a_fresh_line_every_time() {
	// Stride 8 on 8 elements per line: every access lands on a new line.
	assert!((lines_per_access(8, 32, 8) - 1.0).abs() < 1e-12);
	// Larger strides also touch one line per access.
	assert!((lines_per_access(16, 32, 8) - 1.0).abs() < 1e-12);
	assert!((lines_per_access(32, 32, 8) - 1.0).abs() < 1e-12);
}

#[test]
fn the_sweep_reports_a_pair_per_stride() {
	let sweep = stride_sweep(64, 8, &[1, 8, 64]);
	assert_eq!(sweep.len(), 3);
	assert_eq!(sweep[0].0, 1);
	assert!(sweep[0].1 < sweep[1].1);
}

#[test]
fn a_padded_counter_is_a_full_cache_line() {
	assert_eq!(std::mem::size_of::<PaddedAtomic>(), CACHE_LINE);
}

#[test]
fn sharded_counters_sum_to_the_exact_total() {
	let counter = Arc::new(ShardedCounter::new(4));
	hammer_sharded(&counter, 4, 25_000);
	assert_eq!(counter.sum(), 100_000);
	assert_eq!(counter.slot_bytes(), CACHE_LINE);
}

#[test]
fn summarize_reports_the_median_and_the_tail() {
	// Sorted, this is [1, 2, 3, 4, 5, 100]. The median index is 3, which is 4, and
	// the top of the distribution is 100. The average would be about 19, which hides
	// both ends.
	let mut samples = vec![5, 1, 4, 2, 3, 100];
	let stats = summarize(&mut samples);
	assert_eq!(stats.median, 4);
	assert_eq!(stats.p99, 100);
}

#[test]
fn summarize_on_a_sorted_odd_sample() {
	let mut samples = vec![1, 2, 3, 4, 100];
	let stats = summarize(&mut samples);
	assert_eq!(stats.median, 3);
	assert_eq!(stats.p99, 100);
}
