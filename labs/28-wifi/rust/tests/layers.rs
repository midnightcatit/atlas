//! Pin a single station to no collisions, a fixed seed to a repeatable result, every
//! chosen slot to the window, and a rising collision rate with more stations.

use wifi::{contend, simulate, Rng};

#[test]
fn a_single_station_never_collides() {
	let stats = simulate(1, 16, 1024, 200, 42);
	assert_eq!(stats.collisions, 0);
	assert_eq!(stats.collision_rate(), 0.0);
}

#[test]
fn the_same_seed_gives_the_same_run() {
	let a = simulate(8, 16, 1024, 500, 7);
	let b = simulate(8, 16, 1024, 500, 7);
	assert_eq!(a, b);
}

#[test]
fn every_chosen_slot_is_inside_the_window() {
	let mut rng = Rng::new(1);
	let round = contend(50, 32, &mut rng);
	assert_eq!(round.slots.len(), 50);
	assert!(round.slots.iter().all(|&s| s < 32));
}

#[test]
fn a_shared_smallest_slot_is_a_collision() {
	// With more stations than slots, two must share the smallest slot.
	// Seed 42 makes the smallest slot shared by two stations in this lab's generator
	// (the Python lab fixes a different generator, so its seed 3 does not carry over).
	let mut rng = Rng::new(42);
	let round = contend(20, 16, &mut rng);
	assert!(round.collisions >= 2, "collisions {}", round.collisions);
}

#[test]
fn more_stations_collide_more_often() {
	let quiet = simulate(2, 16, 1024, 1000, 11).collision_rate();
	let busy = simulate(12, 16, 1024, 1000, 11).collision_rate();
	assert!(busy > quiet, "quiet {quiet}, busy {busy}");
	assert!(busy > 0.15, "busy {busy}");
}

#[test]
fn a_wider_window_lowers_the_collision_rate() {
	let narrow = simulate(16, 8, 1024, 1000, 5).collision_rate();
	let wide = simulate(16, 128, 1024, 1000, 5).collision_rate();
	assert!(wide < narrow, "narrow {narrow}, wide {wide}");
}
