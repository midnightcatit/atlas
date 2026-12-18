//! Lab 05: a five-stage pipeline and a two-bit branch predictor.
//!
//! The pipeline is the classic IF, ID, EX, MEM, WB, one instruction issued per
//! cycle, with a choice of operand forwarding. It runs a small list of
//! instructions and reports cycles, stalls, and CPI, so a data hazard shows up as
//! cycles rather than as a sentence. The predictor is the two-bit saturating
//! counter, checked against a known pattern next to the one-bit version.

use std::collections::VecDeque;

/// One instruction, described only by what matters for timing: the register it
/// writes, the registers it reads, and whether it is a load. A load's result
/// arrives at the end of the memory stage, one stage later than an arithmetic
/// result, and that is the difference that survives forwarding.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Insn {
	pub name: &'static str,
	pub dest: Option<u8>,
	pub srcs: [Option<u8>; 2],
	pub is_load: bool,
}

impl Insn {
	/// An arithmetic or logic instruction that writes `dest` from `a` and `b`.
	pub fn alu(name: &'static str, dest: u8, a: u8, b: u8) -> Self {
		Self {
			name,
			dest: Some(dest),
			srcs: [Some(a), Some(b)],
			is_load: false,
		}
	}

	/// A load that writes `dest` from the address in `base`.
	pub fn load(name: &'static str, dest: u8, base: u8) -> Self {
		Self {
			name,
			dest: Some(dest),
			srcs: [Some(base), None],
			is_load: true,
		}
	}

	/// A store that reads `src` and the address base, and writes no register.
	pub fn store(name: &'static str, src: u8, base: u8) -> Self {
		Self {
			name,
			dest: None,
			srcs: [Some(src), Some(base)],
			is_load: false,
		}
	}

	fn reads(&self, reg: u8) -> bool {
		self.srcs.iter().any(|s| *s == Some(reg))
	}
}

/// The result of a run.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Timings {
	pub cycles: u32,
	pub retired: u32,
	pub stalls: u32,
}

impl Timings {
	/// Cycles per instruction: total cycles divided by instructions retired.
	pub fn cpi(&self) -> f64 {
		self.cycles as f64 / self.retired as f64
	}
}

/// Run a program through the five-stage pipeline and report the timing.
///
/// The stages are IF, ID, EX, MEM, WB. Each cycle, every stage either advances an
/// instruction or holds it: a stall freezes the front (IF and ID) and pushes a
/// bubble into EX, which is what keeps the instruction order correct. The hazard
/// is checked on the instruction in ID against the ones in EX and MEM.
pub fn simulate(program: &[Insn], forwarding: bool) -> Timings {
	// stage[0] = IF, stage[1] = ID, stage[2] = EX, stage[3] = MEM, stage[4] = WB.
	let mut stage: [Option<Insn>; 5] = [None; 5];
	let mut queue: VecDeque<Insn> = program.iter().copied().collect();

	// Prime IF with the first instruction, so cycle one already has work in the
	// pipe and the totals come out as instructions + four.
	stage[0] = queue.pop_front();

	let mut cycles = 0u32;
	let mut retired = 0u32;
	let mut stalls = 0u32;

	loop {
		if queue.is_empty() && stage.iter().all(|s| s.is_none()) {
			break;
		}
		cycles += 1;

		let stalled = match stage[1] {
			Some(consumer) => hazard(&consumer, stage[2].as_ref(), stage[3].as_ref(), forwarding),
			None => false,
		};

		if stage[4].is_some() {
			retired += 1;
		}

		// Advance WB <- MEM <- EX.
		stage[4] = stage[3].take();
		stage[3] = stage[2].take();

		if stalled {
			stalls += 1;
			stage[2] = None; // a bubble into execute, the front holds
		} else {
			stage[2] = stage[1].take();
			stage[1] = stage[0].take();
			stage[0] = queue.pop_front();
		}
	}

	Timings {
		cycles,
		retired,
		stalls,
	}
}

fn writes_to(producer: &Insn, consumer: &Insn) -> bool {
	match producer.dest {
		Some(d) => consumer.reads(d),
		None => false,
	}
}

/// Whether the consumer in ID must wait for a producer now in EX or MEM.
///
/// With forwarding, an arithmetic result can be routed from EX straight to the
/// consumer, so it never stalls; a load result is only ready after MEM, so a
/// consumer one cycle behind a load still stalls. Without forwarding, the
/// consumer waits until the producer reaches write-back, where the register file
/// write can be read in the same cycle.
fn hazard(consumer: &Insn, ex: Option<&Insn>, mem: Option<&Insn>, forwarding: bool) -> bool {
	if let Some(p) = ex {
		if writes_to(p, consumer) {
			if forwarding {
				if p.is_load {
					return true;
				}
			} else {
				return true;
			}
		}
	}
	if let Some(p) = mem {
		if writes_to(p, consumer) && !forwarding {
			return true;
		}
	}
	false
}

/// A chain where each instruction reads what the one before it wrote, starting
/// with a load. The load-use hazard opens the first stall; the arithmetic hazards
/// follow it.
pub fn dependency_chain() -> Vec<Insn> {
	vec![
		Insn::load("lw", 1, 2),
		Insn::alu("add", 3, 1, 4),
		Insn::alu("sub", 5, 3, 6),
		Insn::alu("and", 7, 5, 6),
		Insn::alu("or", 8, 7, 6),
	]
}

/// Five independent instructions: no data hazards, so the run is the straight
/// through speedup with no stalls.
pub fn independent() -> Vec<Insn> {
	vec![
		Insn::alu("add", 0, 10, 11),
		Insn::alu("sub", 1, 12, 13),
		Insn::alu("and", 2, 14, 15),
		Insn::alu("or", 3, 16, 17),
		Insn::alu("xor", 4, 18, 19),
	]
}

/// Mispredictions a two-bit saturating counter makes on the outcomes.
///
/// The counter starts weakly not taken (state 1) and steps one toward taken or
/// not-taken per outcome, stopping at the ends.
pub fn two_bit_misses(outcomes: &[bool]) -> u32 {
	let mut state: u8 = 1;
	let mut misses = 0;
	for &taken in outcomes {
		let predicted = state >= 2;
		if predicted != taken {
			misses += 1;
		}
		if taken {
			state = (state + 1).min(3);
		} else {
			state = state.saturating_sub(1);
		}
	}
	misses
}

/// Mispredictions a one-bit "last outcome" predictor makes, for comparison.
pub fn one_bit_misses(outcomes: &[bool]) -> u32 {
	let mut last = false;
	let mut misses = 0;
	for &taken in outcomes {
		if last != taken {
			misses += 1;
		}
		last = taken;
	}
	misses
}

/// A model CPI that folds in a branch penalty: each misprediction costs
/// `penalty` cycles, on top of the pipeline cycles. A model, not a chip, since the
/// real penalty is the fetch-to-execute distance.
pub fn cpi_with_branches(base: &Timings, misses: u32, penalty: u32) -> f64 {
	(base.cycles + misses * penalty) as f64 / base.retired as f64
}
