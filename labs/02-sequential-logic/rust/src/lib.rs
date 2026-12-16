//! Lab 02: sequential logic.
//!
//! Feedback is memory, and the clock says when that memory updates. Each cell is
//! built from the one below it and driven explicitly, so the timing is visible in
//! the code rather than hidden in a simulator.

/// A set-reset latch: two cross-coupled gates with a hold state.
#[derive(Default)]
pub struct SrLatch {
	q: bool,
}

impl SrLatch {
	pub fn new() -> Self {
		Self::default()
	}

	pub fn q(&self) -> bool {
		self.q
	}

	/// Set, reset, or hold. Driving both at once is the forbidden state and is ignored.
	pub fn drive(&mut self, set: bool, reset: bool) {
		match (set, reset) {
			(true, false) => self.q = true,
			(false, true) => self.q = false,
			_ => {} // (false, false) holds; (true, true) is forbidden
		}
	}
}

/// A level-sensitive D latch: transparent while enabled, holding otherwise.
#[derive(Default)]
pub struct DLatch {
	q: bool,
}

impl DLatch {
	pub fn new() -> Self {
		Self::default()
	}

	pub fn q(&self) -> bool {
		self.q
	}

	pub fn tick(&mut self, enable: bool, d: bool) -> bool {
		if enable {
			self.q = d;
		}
		self.q
	}
}

/// An edge-triggered D flip-flop: samples `d` only on a rising clock edge.
#[derive(Default)]
pub struct Dff {
	q: bool,
	prev_clk: bool,
}

impl Dff {
	pub fn new() -> Self {
		Self::default()
	}

	pub fn q(&self) -> bool {
		self.q
	}

	/// Advance one time step with the clock level and the data input. Returns `q`.
	pub fn tick(&mut self, clk: bool, d: bool) -> bool {
		let rising = !self.prev_clk && clk;
		if rising {
			self.q = d;
		}
		self.prev_clk = clk;
		self.q
	}
}

/// Eight edge-triggered flip-flops sharing a clock: a byte register.
#[derive(Default)]
pub struct Register8 {
	flops: [Dff; 8],
}

impl Register8 {
	pub fn new() -> Self {
		Self::default()
	}

	pub fn value(&self) -> u8 {
		let mut v = 0u8;
		for (i, f) in self.flops.iter().enumerate() {
			if f.q() {
				v |= 1 << i;
			}
		}
		v
	}

	/// Advance one time step; the word is captured on the rising edge.
	pub fn tick(&mut self, clk: bool, value: u8) -> u8 {
		for (i, f) in self.flops.iter_mut().enumerate() {
			f.tick(clk, (value >> i) & 1 == 1);
		}
		self.value()
	}
}

/// A chain of flip-flops that carries an outside signal into the local clock.
pub struct Synchronizer {
	stages: Vec<bool>,
}

impl Synchronizer {
	pub fn new(depth: usize) -> Self {
		Self {
			stages: vec![false; depth.max(1)],
		}
	}

	/// Shift a fresh sample in and return the value that reached the end.
	pub fn push(&mut self, input: bool) -> bool {
		for i in (1..self.stages.len()).rev() {
			self.stages[i] = self.stages[i - 1];
		}
		self.stages[0] = input;
		self.settled()
	}

	pub fn settled(&self) -> bool {
		*self.stages.last().unwrap_or(&false)
	}
}

/// The states of a detector for the input sequence `101`.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum DetState {
	// The reset state: a fresh detector waits in S0 for the first bit.
	#[default]
	S0,
	S1,
	S2,
	S3,
}

/// A Moore-style sequence detector: the output is high the cycle after `101`.
#[derive(Default)]
pub struct SeqDetector {
	state: DetState,
}

impl SeqDetector {
	pub fn new() -> Self {
		Self {
			state: DetState::S0,
		}
	}

	pub fn state(&self) -> DetState {
		self.state
	}

	/// Feed one input bit and return this cycle's output.
	pub fn step(&mut self, input: bool) -> bool {
		use DetState::*;
		let (next, out) = match (self.state, input) {
			(S0, true) => (S1, false),
			(S0, false) => (S0, false),
			(S1, true) => (S1, false),
			(S1, false) => (S2, false),
			(S2, true) => (S3, true),
			(S2, false) => (S0, false),
			(S3, true) => (S1, false),
			(S3, false) => (S2, false),
		};
		self.state = next;
		out
	}
}
