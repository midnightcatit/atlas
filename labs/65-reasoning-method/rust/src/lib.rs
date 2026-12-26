//! Lab 55: the reasoning method. A back-of-envelope estimator.

pub const SECONDS_PER_DAY: f64 = 86_400.0;
pub const DAYS_PER_YEAR: f64 = 365.0;

/// Average queries per second from daily active users and actions per user.
pub fn qps(dau: f64, actions_per_user_per_day: f64) -> f64 {
	dau * actions_per_user_per_day / SECONDS_PER_DAY
}

/// Peak rate from the average, by the factor traffic spikes.
pub fn peak_qps(avg_qps: f64, peak_factor: f64) -> f64 {
	avg_qps * peak_factor
}

/// Bytes stored over `years` at a steady write rate.
pub fn storage_bytes(rows_per_day: f64, bytes_per_row: f64, years: f64) -> f64 {
	rows_per_day * DAYS_PER_YEAR * years * bytes_per_row
}

/// Number of servers to carry a peak rate, rounded up, at least one.
pub fn servers_for(peak_rate: f64, capacity_per_server: f64) -> u64 {
	assert!(capacity_per_server > 0.0, "capacity must be positive");
	let n = (peak_rate / capacity_per_server).ceil() as i64;
	n.max(1) as u64
}

/// The read-to-write ratio, which decides where a cache helps.
pub fn read_to_write(reads: f64, writes: f64) -> f64 {
	assert!(writes > 0.0, "writes must be positive");
	reads / writes
}
