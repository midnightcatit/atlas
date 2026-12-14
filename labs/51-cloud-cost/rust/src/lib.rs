//! Lab 51: a cost model that finds the egress and idle spend.
//!
//! A cloud bill is a set of lines, each a price times a quantity, and two lines go
//! wrong most often. Egress is charged by the byte out and is easy to under-estimate.
//! Idle is capacity paid for and not used, and it never appears as its own line on the
//! bill. This module builds the bill from a few inputs, ranks the lines, isolates the
//! waste, and answers a what-if about one change, such as moving to a store with no
//! egress charge.

#[derive(Clone, Debug)]
pub struct LineItem {
	pub name: String,
	pub cost: f64,
}

#[derive(Clone, Debug)]
pub struct CostModel {
	pub storage_gb: f64,
	pub storage_price: f64, // per GB-month
	pub egress_gb: f64,
	pub egress_price: f64, // per GB
	pub instances: u64,
	pub hours: f64,
	pub instance_price: f64, // per instance-hour
	pub utilization: f64,    // 0..1
	pub requests: u64,
	pub request_price: f64, // per million
}

impl CostModel {
	pub fn compute(&self) -> f64 {
		self.instances as f64 * self.hours * self.instance_price
	}

	pub fn storage(&self) -> f64 {
		self.storage_gb * self.storage_price
	}

	pub fn egress(&self) -> f64 {
		self.egress_gb * self.egress_price
	}

	pub fn requests_cost(&self) -> f64 {
		self.requests as f64 / 1_000_000.0 * self.request_price
	}

	/// The share of the compute line spent on capacity that was not used.
	pub fn idle(&self) -> f64 {
		self.compute() * (1.0 - self.utilization)
	}

	pub fn total(&self) -> f64 {
		self.compute() + self.storage() + self.egress() + self.requests_cost()
	}

	pub fn lines(&self) -> Vec<LineItem> {
		vec![
			LineItem { name: "egress".into(), cost: self.egress() },
			LineItem { name: "compute".into(), cost: self.compute() },
			LineItem { name: "storage".into(), cost: self.storage() },
			LineItem { name: "requests".into(), cost: self.requests_cost() },
		]
	}

	/// The billed lines, largest first, so the surprise is not a surprise.
	pub fn ranked(&self) -> Vec<LineItem> {
		let mut items = self.lines();
		items.sort_by(|a, b| b.cost.partial_cmp(&a.cost).unwrap_or(std::cmp::Ordering::Equal));
		items
	}

	/// The two invisible costs: egress and the idle share of compute.
	pub fn waste(&self) -> Vec<LineItem> {
		let mut items = vec![
			LineItem { name: "egress".into(), cost: self.egress() },
			LineItem { name: "idle".into(), cost: self.idle() },
		];
		items.sort_by(|a, b| b.cost.partial_cmp(&a.cost).unwrap_or(std::cmp::Ordering::Equal));
		items
	}

	/// The total if egress were free, as on a zero-egress store.
	pub fn without_egress(&self) -> f64 {
		self.total() - self.egress()
	}
}
