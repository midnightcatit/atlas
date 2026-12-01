//! Lab 00: bits and gates.
//!
//! Everything is built from one primitive, `nand`, the way a standard-cell
//! library is built from a handful of characterized cells. Nothing here is
//! clever; the point is that each layer is defined only in terms of the layer
//! below it, so the tests can pin one to the next.

/// The one primitive: NAND is `0` only when both inputs are `1`.
pub fn nand(a: bool, b: bool) -> bool {
	!(a && b)
}

pub fn not(a: bool) -> bool {
	nand(a, a)
}

pub fn and(a: bool, b: bool) -> bool {
	not(nand(a, b))
}

pub fn or(a: bool, b: bool) -> bool {
	nand(not(a), not(b))
}

/// XOR, built from four NANDs the standard way.
pub fn xor(a: bool, b: bool) -> bool {
	nand(nand(a, nand(a, b)), nand(b, nand(a, b)))
}

/// A 2:1 multiplexer: passes `a` when `sel` is false, `b` when true.
pub fn mux(sel: bool, a: bool, b: bool) -> bool {
	or(and(not(sel), a), and(sel, b))
}

/// A full adder: returns `(sum, carry_out)`.
pub fn full_adder(a: bool, b: bool, cin: bool) -> (bool, bool) {
	(
		xor(xor(a, b), cin),
		or(and(a, b), or(and(b, cin), and(a, cin))),
	)
}

/// Ripple-carry add of two equal-width vectors, least significant bit first.
/// Returns `(sum_bits, carry_out)`.
pub fn ripple_add(a: &[bool], b: &[bool]) -> (Vec<bool>, bool) {
	assert_eq!(a.len(), b.len(), "operands must be the same width");
	let mut carry = false;
	let mut sum = Vec::with_capacity(a.len());
	for i in 0..a.len() {
		let (s, c) = full_adder(a[i], b[i], carry);
		sum.push(s);
		carry = c;
	}
	(sum, carry)
}

/// An unsigned value as a fixed-width bit vector, least significant bit first.
pub fn to_bits(value: u64, width: usize) -> Vec<bool> {
	let mut v = value;
	let mut out = Vec::with_capacity(width);
	for _ in 0..width {
		out.push((v & 1) == 1);
		v >>= 1;
	}
	out
}

/// A bit vector, least significant bit first, as an unsigned value.
pub fn from_bits(bits: &[bool]) -> u64 {
	let mut value = 0u64;
	for (i, &bit) in bits.iter().enumerate() {
		if bit {
			value |= 1 << i;
		}
	}
	value
}

/// A D flip-flop: samples `d` on an edge and holds it.
#[derive(Default)]
pub struct Dff {
	q: bool,
}

impl Dff {
	pub fn new() -> Self {
		Self { q: false }
	}

	/// Capture `d` on the current edge; returns the stored value.
	pub fn tick(&mut self, d: bool) -> bool {
		self.q = d;
		self.q
	}

	pub fn q(&self) -> bool {
		self.q
	}
}

/// Eight D flip-flops sharing a clock: a byte register.
#[derive(Default)]
pub struct Register8 {
	flops: [Dff; 8],
}

impl Register8 {
	pub fn new() -> Self {
		Self::default()
	}

	/// Capture a byte on the edge; returns the stored value.
	pub fn tick(&mut self, value: u8) -> u8 {
		for (i, flop) in self.flops.iter_mut().enumerate() {
			flop.tick((value >> i) & 1 == 1);
		}
		self.value()
	}

	pub fn value(&self) -> u8 {
		let mut v = 0u8;
		for (i, flop) in self.flops.iter().enumerate() {
			if flop.q() {
				v |= 1 << i;
			}
		}
		v
	}
}

/// The instruction set of the toy machine. Each opcode acts on the accumulator.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Insn {
	Load(u8),
	Add(u8),
	Sub(u8),
	Xor(u8),
	Halt,
}

/// A minimal accumulator machine: one register, a program counter, and a halt flag.
#[derive(Default)]
pub struct Machine {
	acc: u8,
	pc: usize,
	halted: bool,
}

impl Machine {
	pub fn new() -> Self {
		Self::default()
	}

	pub fn acc(&self) -> u8 {
		self.acc
	}

	pub fn halted(&self) -> bool {
		self.halted
	}

	/// Execute instructions until a `Halt` or the end of the program.
	pub fn run(&mut self, program: &[Insn]) {
		while !self.halted && self.pc < program.len() {
			let insn = program[self.pc];
			self.step(insn);
		}
	}

	/// Execute a single instruction.
	pub fn step(&mut self, insn: Insn) {
		self.pc += 1;
		match insn {
			Insn::Load(v) => self.acc = v,
			Insn::Add(v) => self.acc = self.acc.wrapping_add(v),
			Insn::Sub(v) => self.acc = self.acc.wrapping_sub(v),
			Insn::Xor(v) => self.acc ^= v,
			Insn::Halt => self.halted = true,
		}
	}
}
