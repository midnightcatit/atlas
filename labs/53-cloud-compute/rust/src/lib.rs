//! Lab 43: a cold-start versus idle-cost model for the three compute shapes.
//!
//! Each shape has an idle cost, paid whether or not traffic arrives, and a
//! per-request cost, paid per request. The always-on shape is all idle and no
//! per-request term; the serverless shape is the reverse. Where two shapes cost
//! the same is a request count you can compute. The cold-start model turns an
//! arrival rate and a keep-alive window into the fraction of requests that pay
//! the cold penalty.

/// One compute shape: an idle cost a month and a cost per request.
#[derive(Clone, Copy, Debug)]
pub struct Shape {
	pub name: &'static str,
	pub idle_per_month: f64,
	pub per_request: f64,
}

impl Shape {
	/// The cost of this shape for a given number of requests a month.
	pub fn monthly_cost(&self, requests: f64) -> f64 {
		assert!(requests >= 0.0, "requests cannot be negative");
		self.idle_per_month + self.per_request * requests
	}
}

/// The monthly request count where two shapes cost the same.
///
/// Solves `a.idle + a.per * n == b.idle + b.per * n` for n. Two shapes with the
/// same per-request cost never cross.
pub fn crossover_requests(a: &Shape, b: &Shape) -> f64 {
	let denom = a.per_request - b.per_request;
	assert!(denom != 0.0, "the shapes never cross: same per-request cost");
	(b.idle_per_month - a.idle_per_month) / denom
}

/// Average request latency, given the fraction that pay a cold start.
pub fn avg_latency_ms(cold_ms: f64, warm_ms: f64, cold_fraction: f64) -> f64 {
	assert!((0.0..=1.0).contains(&cold_fraction), "cold_fraction is a probability");
	cold_fraction * cold_ms + (1.0 - cold_fraction) * warm_ms
}

/// The fraction of requests that arrive after a gap longer than keep-alive.
///
/// With arrivals spread out, the chance the next request comes after more than
/// `keep_alive` is `exp(-rate * keep_alive)`, the chance the warm copy has been
/// reclaimed and the request pays a cold start.
pub fn cold_fraction_from_gap(rate_per_minute: f64, keep_alive_minutes: f64) -> f64 {
	assert!(rate_per_minute >= 0.0 && keep_alive_minutes >= 0.0, "rate and keep-alive cannot be negative");
	(-rate_per_minute * keep_alive_minutes).exp()
}
