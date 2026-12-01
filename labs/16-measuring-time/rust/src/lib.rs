//! Lab 16: a monotonic clock and a percentile calculation over a latency sample.
//!
//! Two pieces. A timer that reads elapsed time from a monotonic source, so a
//! duration is always real and never negative. And a set of functions that
//! describe a sample of durations: a percentile by the nearest-rank method, a
//! fixed-width histogram, and a summary that puts the mean next to the tail.

use std::sync::OnceLock;
use std::time::Instant;

/// A fixed reference point for the process, so `now_ns` returns a monotonic
/// timestamp rather than an elapsed-since-this-call value.
static EPOCH: OnceLock<Instant> = OnceLock::new();

/// A monotonic timer. `Instant` on the standard library never goes backwards, so
/// the gap between two readings is a real elapsed duration.
pub struct Timer {
	start: Instant,
}

impl Timer {
	/// Start the timer now.
	pub fn start() -> Self {
		Self { start: Instant::now() }
	}

	/// Nanoseconds elapsed since the timer started.
	pub fn elapsed_ns(&self) -> u64 {
		self.start.elapsed().as_nanos() as u64
	}
}

/// The percentile of a sample, in nanoseconds, by the nearest-rank method.
///
/// Sort the sample, then take the value at rank `ceil(p/100 * n)`, clamped to the
/// sample `[1, n]`. A `p` of 0 gives the smallest sample and a `p` of 100 gives
/// the largest. The sample is not modified.
pub fn percentile(sample: &[u64], p: f64) -> u64 {
	assert!(!sample.is_empty(), "sample must not be empty");
	let mut sorted = sample.to_vec();
	sorted.sort_unstable();
	nearest_rank(&sorted, p)
}

/// The nearest-rank lookup on an already sorted slice, kept separate so the sort
/// cost is paid once when several percentiles are read.
fn nearest_rank(sorted: &[u64], p: f64) -> u64 {
	let n = sorted.len() as f64;
	let rank = (p / 100.0 * n).ceil() as i64;
	let rank = rank.clamp(1, sorted.len() as i64);
	sorted[(rank - 1) as usize]
}

/// A fixed-width histogram of a sample. Bin `i` counts the samples in
/// `[i * width, (i + 1) * width)`. Returns the counts, one per bin, long enough
/// to hold the largest sample.
pub fn histogram(sample: &[u64], width: u64) -> Vec<u64> {
	assert!(width > 0, "bin width must be positive");
	let max = sample.iter().copied().max().unwrap_or(0);
	let bins = (max / width) as usize + 1;
	let mut counts = vec![0u64; bins];
	for &v in sample {
		counts[(v / width) as usize] += 1;
	}
	counts
}

/// A one-line description of a latency sample.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Summary {
	pub count: usize,
	pub mean: f64,
	pub p50: u64,
	pub p90: u64,
	pub p99: u64,
	pub p999: u64,
	pub max: u64,
}

/// Gather the summary statistics for a sample, sorting once.
pub fn summarize(sample: &[u64]) -> Summary {
	assert!(!sample.is_empty(), "sample must not be empty");
	let mut sorted = sample.to_vec();
	sorted.sort_unstable();
	let sum: u64 = sorted.iter().sum();
	Summary {
		count: sorted.len(),
		mean: sum as f64 / sorted.len() as f64,
		p50: nearest_rank(&sorted, 50.0),
		p90: nearest_rank(&sorted, 90.0),
		p99: nearest_rank(&sorted, 99.0),
		p999: nearest_rank(&sorted, 99.9),
		max: *sorted.last().expect("sample is non-empty"),
	}
}

/// A monotonic clock read, in nanoseconds since the process first called it, for
/// timing real work. This is the value the timer brackets, and it is the reading
/// whose cost the harness must account for.
pub fn now_ns() -> u64 {
	let epoch = EPOCH.get_or_init(Instant::now);
	epoch.elapsed().as_nanos() as u64
}
