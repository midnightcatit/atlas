//! Lab 50: an RPO and RTO model for a failover strategy.
//!
//! A recovery point objective is how much data you may lose, and a recovery time
//! objective is how long you may be down. This module turns a strategy, a backup
//! cadence, a replication lag, and a failover made of stages, into those two numbers.
//! It also computes the availability of components on one path and of redundant
//! copies, and turns an availability target into annual downtime.

pub const MINUTES_PER_YEAR: f64 = (365 * 24 * 60) as f64;

#[derive(Clone, Debug)]
pub struct Strategy {
	pub name: String,
	pub backup_interval_min: f64,
	pub detect_min: f64,
	pub failover_min: f64,
	pub redirect_min: f64,
	/// None means no replica; Some(0.0) means a synchronous replica with no lag.
	pub replication_lag_min: Option<f64>,
}

impl Strategy {
	pub fn new(
		name: &str,
		backup_interval_min: f64,
		detect_min: f64,
		failover_min: f64,
		redirect_min: f64,
		replication_lag_min: Option<f64>,
	) -> Self {
		Strategy {
			name: name.to_string(),
			backup_interval_min,
			detect_min,
			failover_min,
			redirect_min,
			replication_lag_min,
		}
	}

	/// The age of the newest recoverable copy: the smaller of the backup age and the lag.
	pub fn rpo(&self) -> f64 {
		match self.replication_lag_min {
			None => self.backup_interval_min,
			Some(lag) => self.backup_interval_min.min(lag),
		}
	}

	/// The time from the failure to serving traffic again.
	pub fn rto(&self) -> f64 {
		self.detect_min + self.failover_min + self.redirect_min
	}
}

/// Components on the same path: all must work, so the probabilities multiply.
pub fn availability_series(availabilities: &[f64]) -> f64 {
	availabilities.iter().product()
}

/// Redundant components: all must fail, so the failure probabilities multiply.
pub fn availability_parallel(availabilities: &[f64]) -> f64 {
	1.0 - availabilities.iter().fold(1.0, |acc, a| acc * (1.0 - a))
}

/// Downtime in a year for an availability, in minutes.
pub fn annual_downtime_minutes(availability: f64) -> f64 {
	(1.0 - availability) * MINUTES_PER_YEAR
}
