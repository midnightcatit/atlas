//! Lab 44: a durability and tier-cost model for cloud storage.
//!
//! Durability comes from redundancy: keep more than one independent copy and the
//! chance they are all lost is the product of the individual chances, so the
//! nines add up. Tier cost comes from two prices, one to store a gigabyte for a
//! year and one to read it, plus a minimum storage duration. The cheapest tier is
//! the one whose two prices best match how often you actually read.

/// The chance every independent copy is lost over the period.
pub fn loss_probability(copies: u32, per_copy_loss: f64) -> f64 {
	assert!(copies >= 1, "there must be at least one copy");
	assert!((0.0..=1.0).contains(&per_copy_loss), "per_copy_loss is a probability");
	per_copy_loss.powi(copies as i32)
}

/// Nines of durability for a number of independent copies.
///
/// Nines is `-log10(loss)`. For independent copies the loss multiplies, so the
/// nines add.
pub fn durability_nines(copies: u32, per_copy_loss: f64) -> f64 {
	let loss = loss_probability(copies, per_copy_loss);
	if loss == 0.0 {
		return f64::INFINITY;
	}
	-loss.log10()
}

/// One storage tier: a storage price, a retrieval price, a minimum duration.
#[derive(Clone, Copy, Debug)]
pub struct Tier {
	pub name: &'static str,
	pub storage_per_gb_year: f64,
	pub retrieval_per_gb: f64,
	pub min_duration_days: u32,
}

impl Tier {
	/// The cost of holding `gb` and reading it `reads_per_year` times.
	pub fn annual_cost(&self, gb: f64, reads_per_year: f64) -> f64 {
		assert!(gb >= 0.0 && reads_per_year >= 0.0, "gb and reads cannot be negative");
		self.storage_per_gb_year * gb + self.retrieval_per_gb * reads_per_year * gb
	}

	/// The cost when data is deleted before the minimum storage duration.
	///
	/// Storage is billed for the full minimum even if the data is deleted early.
	pub fn early_delete_cost(&self, gb: f64, days_stored: f64) -> f64 {
		let billed_days = days_stored.max(self.min_duration_days as f64);
		self.storage_per_gb_year * gb * billed_days / 365.0
	}
}

/// The tier with the lowest annual cost for the given access pattern.
pub fn cheapest_tier<'a>(tiers: &'a [Tier], gb: f64, reads_per_year: f64) -> &'a Tier {
	assert!(!tiers.is_empty(), "there must be at least one tier");
	tiers
		.iter()
		.min_by(|a, b| {
			a.annual_cost(gb, reads_per_year)
				.partial_cmp(&b.annual_cost(gb, reads_per_year))
				.unwrap()
		})
		.unwrap()
}
