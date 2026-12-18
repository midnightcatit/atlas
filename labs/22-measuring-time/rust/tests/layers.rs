//! Pin the percentile arithmetic to values worked out by hand, and confirm the
//! timer never reports a duration that goes backwards.

use measuring_time::{histogram, now_ns, percentile, summarize, Timer};

#[test]
fn percentile_uses_nearest_rank_on_a_known_sample() {
	// n = 10, so p50 is rank 5, p90 is rank 9, p99 is rank 10.
	let sample = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
	assert_eq!(percentile(&sample, 0.0), 1);
	assert_eq!(percentile(&sample, 50.0), 5);
	assert_eq!(percentile(&sample, 90.0), 9);
	assert_eq!(percentile(&sample, 99.0), 10);
	assert_eq!(percentile(&sample, 100.0), 10);
}

#[test]
fn percentile_never_decreases_as_p_increases() {
	let sample: Vec<u64> = (1..=1000).map(|i| i * i).collect();
	let mut last = 0;
	for p in [0.0, 10.0, 25.0, 50.0, 75.0, 90.0, 99.0, 99.9, 100.0] {
		let v = percentile(&sample, p);
		assert!(v >= last, "percentile dropped going up in p");
		last = v;
	}
}

#[test]
fn percentile_of_a_single_sample_is_that_sample() {
	assert_eq!(percentile(&[42], 0.0), 42);
	assert_eq!(percentile(&[42], 50.0), 42);
	assert_eq!(percentile(&[42], 100.0), 42);
}

#[test]
fn histogram_counts_sum_to_the_sample_size() {
	let sample: Vec<u64> = (0..100).collect();
	let counts = histogram(&sample, 10);
	assert_eq!(counts.iter().sum::<u64>(), 100);
	// Every ten-wide bin holds exactly ten of the values 0..100.
	assert!(counts.iter().all(|&c| c == 10), "bins should be evenly filled: {counts:?}");
}

#[test]
fn summary_separates_the_mean_from_the_tail() {
	// Ninety-nine fast samples and one very slow one: the mean stays low, but the
	// maximum and the top percentile expose the tail.
	let mut sample = vec![100u64; 999];
	sample.push(100_000);
	let s = summarize(&sample);
	assert_eq!(s.count, 1000);
	assert!(s.mean < 300.0, "mean should stay near the fast mass, got {}", s.mean);
	assert_eq!(s.p999, 100_000);
	assert_eq!(s.max, 100_000);
}

#[test]
fn the_timer_never_goes_backwards() {
	let t = Timer::start();
	let first = t.elapsed_ns();
	let second = t.elapsed_ns();
	assert!(second >= first, "elapsed time went backwards");
	// Two bare reads of the monotonic clock must also be non-decreasing.
	let a = now_ns();
	let b = now_ns();
	assert!(b >= a, "monotonic clock went backwards");
}
