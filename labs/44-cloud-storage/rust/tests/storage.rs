//! Pin the durability arithmetic and the tier cost to values worked out by hand,
//! so both are checked and not just printed.

use cloud_storage::{cheapest_tier, durability_nines, loss_probability, Tier};

const HOT: Tier = Tier { name: "hot", storage_per_gb_year: 0.28, retrieval_per_gb: 0.0, min_duration_days: 0 };
const COOL: Tier = Tier { name: "cool", storage_per_gb_year: 0.12, retrieval_per_gb: 0.01, min_duration_days: 30 };
const ARCHIVE: Tier =
	Tier { name: "archive", storage_per_gb_year: 0.012, retrieval_per_gb: 0.1, min_duration_days: 180 };

fn close(a: f64, b: f64) -> bool {
	(a - b).abs() < 1e-9
}

#[test]
fn one_copy_is_two_nines_at_one_percent() {
	assert!(close(durability_nines(1, 0.01), 2.0));
}

#[test]
fn copies_add_nines() {
	assert!(close(durability_nines(6, 0.01), 12.0));
}

#[test]
fn two_copies_square_the_loss() {
	assert!(close(loss_probability(2, 0.01), 1e-4));
}

#[test]
fn annual_cost_is_storage_plus_retrieval() {
	assert!(close(COOL.annual_cost(1.0, 10.0), 0.22));
	assert!(close(ARCHIVE.annual_cost(1.0, 10.0), 1.012));
}

#[test]
fn cheapest_tier_follows_the_read_frequency() {
	let tiers = [HOT, COOL, ARCHIVE];
	assert_eq!(cheapest_tier(&tiers, 1.0, 0.5).name, "archive");
	assert_eq!(cheapest_tier(&tiers, 1.0, 2.0).name, "cool");
	assert_eq!(cheapest_tier(&tiers, 1.0, 20.0).name, "hot");
}

#[test]
fn deleting_early_pays_the_minimum_duration() {
	assert!(close(COOL.early_delete_cost(1.0, 10.0), 0.12 * 30.0 / 365.0));
}
