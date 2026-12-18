//! Lab 28: a CSMA/CA backoff simulator.
//!
//! WiFi avoids collisions instead of detecting them, by having every station wait a
//! random number of idle slots before it transmits. This lab runs that contention:
//! stations pick a backoff in a window, the smallest slot wins, and if two or more
//! pick it they collide and everyone doubles the window. The result is a collision
//! rate you can watch rise with the number of stations.

/// A small deterministic generator, so a seed gives the same run every time. The
/// exact sequence does not matter; that it repeats does.
pub struct Rng {
	state: u64,
}

impl Rng {
	pub fn new(seed: u64) -> Self {
		Rng { state: seed | 1 }
	}

	pub fn next_u64(&mut self) -> u64 {
		let mut x = self.state;
		x ^= x << 13;
		x ^= x >> 7;
		x ^= x << 17;
		self.state = x;
		x
	}

	/// A value in `0..n`.
	pub fn below(&mut self, n: u64) -> u64 {
		self.next_u64() % n
	}
}

/// One contention round: the backoff each station picked and whether the smallest
/// slot was shared.
#[derive(Debug, PartialEq, Eq)]
pub struct Round {
	pub slots: Vec<u64>,
	pub collisions: usize,
}

/// Run one round. If the smallest backoff is picked once, that station wins and there
/// is no collision. If it is picked by more than one, those stations collide.
pub fn contend(stations: usize, window: u64, rng: &mut Rng) -> Round {
	assert!(stations >= 1, "at least one station");
	assert!(window >= 1, "the window must have at least one slot");
	let slots: Vec<u64> = (0..stations).map(|_| rng.below(window)).collect();
	let min = *slots.iter().min().unwrap();
	let count = slots.iter().filter(|&&s| s == min).count();
	Round {
		slots,
		collisions: if count > 1 { count } else { 0 },
	}
}

/// The outcome of many frames.
#[derive(Debug, PartialEq, Eq)]
pub struct Stats {
	pub rounds: usize,
	pub collisions: usize,
}

impl Stats {
	pub fn collision_rate(&self) -> f64 {
		self.collisions as f64 / self.rounds as f64
	}
}

/// Simulate `frames` transmissions. A frame keeps contending until it wins a round,
/// doubling the window on every collision up to `max_window` and resetting on a win.
pub fn simulate(stations: usize, base_window: u64, max_window: u64, frames: usize, seed: u64) -> Stats {
	let mut rng = Rng::new(seed);
	let mut stats = Stats {
		rounds: 0,
		collisions: 0,
	};
	for _ in 0..frames {
		let mut window = base_window;
		loop {
			stats.rounds += 1;
			let round = contend(stations, window, &mut rng);
			if round.collisions > 0 {
				stats.collisions += 1;
				window = (window * 2).min(max_window);
			} else {
				break;
			}
		}
	}
	stats
}
