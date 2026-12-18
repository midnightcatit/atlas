//! Lab 06: a set-associative cache simulator with LRU replacement.
//!
//! A cache is a number of sets; each set holds a fixed number of lines. An address
//! is cut into a tag, an index, and an offset. The index picks the set, the tag is
//! compared against the lines already in that set, and a full set evicts its least
//! recently used line. Run an address trace through it and count the hits.

/// One line in a cache: a tag and the tick it was last used on, for LRU.
#[derive(Clone, Copy, Debug, Default)]
struct Line {
	valid: bool,
	tag: u64,
	last_used: u64,
}

/// What happened on a single access, for tracing and tests.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Access {
	pub hit: bool,
	pub set: usize,
	pub tag: u64,
}

/// A set-associative cache with LRU replacement.
pub struct Cache {
	ways: usize,
	line_bytes: usize,
	sets: Vec<Vec<Line>>,
	tick: u64,
	hits: u64,
	misses: u64,
}

impl Cache {
	/// Build a cache from its total size in bytes, its associativity, and its line
	/// size. The number of sets falls out of the three.
	pub fn new(size_bytes: usize, ways: usize, line_bytes: usize) -> Self {
		assert!(ways >= 1, "associativity must be at least one");
		assert!(line_bytes >= 1, "line size must be at least one byte");
		let total_lines = size_bytes / line_bytes;
		assert!(
			total_lines >= ways,
			"cache of {size_bytes} bytes is too small for {ways} ways of {line_bytes}-byte lines"
		);
		let num_sets = total_lines / ways;
		Self {
			ways,
			line_bytes,
			sets: vec![vec![Line::default(); ways]; num_sets],
			tick: 0,
			hits: 0,
			misses: 0,
		}
	}

	pub fn num_sets(&self) -> usize {
		self.sets.len()
	}

	pub fn ways(&self) -> usize {
		self.ways
	}

	pub fn hits(&self) -> u64 {
		self.hits
	}

	pub fn misses(&self) -> u64 {
		self.misses
	}

	pub fn accesses(&self) -> u64 {
		self.hits + self.misses
	}

	/// The hit rate over every access so far, or 0.0 before the first access.
	pub fn hit_rate(&self) -> f64 {
		let total = self.accesses();
		if total == 0 {
			0.0
		} else {
			self.hits as f64 / total as f64
		}
	}

	/// Read one byte address, update the cache, and return the outcome.
	pub fn access(&mut self, addr: u64) -> Access {
		self.tick += 1;
		let block = addr / self.line_bytes as u64;
		let num_sets = self.sets.len() as u64;
		let set = (block % num_sets) as usize;
		let tag = block / num_sets;

		let slots = &mut self.sets[set];

		if let Some(slot) = slots.iter_mut().find(|l| l.valid && l.tag == tag) {
			slot.last_used = self.tick;
			self.hits += 1;
			return Access { hit: true, set, tag };
		}

		if let Some(slot) = slots.iter_mut().find(|l| !l.valid) {
			*slot = Line { valid: true, tag, last_used: self.tick };
		} else {
			// Every way is full, so the line untouched for the longest leaves.
			let victim = slots
				.iter()
				.enumerate()
				.min_by_key(|(_, l)| l.last_used)
				.map(|(i, _)| i)
				.expect("a set always has at least one way");
			slots[victim] = Line { valid: true, tag, last_used: self.tick };
		}

		self.misses += 1;
		Access { hit: false, set, tag }
	}

	/// Run a whole trace and return the outcome of each access in order.
	pub fn run(&mut self, trace: &[u64]) -> Vec<Access> {
		trace.iter().map(|&addr| self.access(addr)).collect()
	}

	/// Clear every line and reset the counters.
	pub fn reset(&mut self) {
		for set in &mut self.sets {
			for line in set.iter_mut() {
				*line = Line::default();
			}
		}
		self.tick = 0;
		self.hits = 0;
		self.misses = 0;
	}
}

/// Address traces to run through the cache.
pub mod traces {
	/// Read forward through `lines` lines, visiting each line `per_line` times.
	pub fn sequential(lines: u64, line_bytes: u64, per_line: u64) -> Vec<u64> {
		(0..lines * per_line)
			.map(|i| (i / per_line) * line_bytes + (i % per_line) * 4)
			.collect()
	}

	/// Step by a fixed stride, `count` times.
	pub fn strided(count: u64, stride: u64) -> Vec<u64> {
		(0..count).map(|i| i * stride).collect()
	}

	/// Loop over a region of `region` lines, `repeats` times.
	pub fn looping(region: u64, line_bytes: u64, repeats: u64) -> Vec<u64> {
		let mut out = Vec::new();
		for _ in 0..repeats {
			for i in 0..region {
				out.push(i * line_bytes);
			}
		}
		out
	}

	/// Two addresses that share a set but differ in tag, alternating `count` times.
	pub fn thrash(sets: u64, line_bytes: u64, count: u64) -> Vec<u64> {
		(0..count).map(|i| (i % 2) * sets * line_bytes).collect()
	}
}
