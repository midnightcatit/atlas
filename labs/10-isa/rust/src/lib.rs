//! Lab 04: a small instruction set, encoded and executed.
//!
//! An instruction is a 32-bit word: opcode (6) | rd (4) | rs (4) | rt (4) | imm
//! (14). The opcode says how to read the rest, which is the whole idea of an
//! instruction format. Encode, decode, then run the machine and check the result.

pub const REGS: usize = 8;
pub const MEM: usize = 256;

/// The instruction set. Immediates are signed, and branches are relative to the
/// branch instruction itself.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Insn {
	LoadImm { rd: u8, imm: i16 },
	Add { rd: u8, rs: u8, rt: u8 },
	Sub { rd: u8, rs: u8, rt: u8 },
	And { rd: u8, rs: u8, rt: u8 },
	Or { rd: u8, rs: u8, rt: u8 },
	Xor { rd: u8, rs: u8, rt: u8 },
	Load { rd: u8, rs: u8, imm: i16 },
	Store { rt: u8, rs: u8, imm: i16 },
	Beq { rs: u8, rt: u8, imm: i16 },
	Bne { rs: u8, rt: u8, imm: i16 },
	Jmp { imm: i16 },
	Halt,
}

/// Encode an instruction into its 32-bit word.
pub fn encode(insn: Insn) -> u32 {
	let (op, rd, rs, rt, imm): (u32, u32, u32, u32, u32) = match insn {
		Insn::LoadImm { rd, imm } => (0, rd as u32, 0, 0, imm as u32),
		Insn::Add { rd, rs, rt } => (1, rd as u32, rs as u32, rt as u32, 0),
		Insn::Sub { rd, rs, rt } => (2, rd as u32, rs as u32, rt as u32, 0),
		Insn::And { rd, rs, rt } => (3, rd as u32, rs as u32, rt as u32, 0),
		Insn::Or { rd, rs, rt } => (4, rd as u32, rs as u32, rt as u32, 0),
		Insn::Xor { rd, rs, rt } => (5, rd as u32, rs as u32, rt as u32, 0),
		Insn::Load { rd, rs, imm } => (6, rd as u32, rs as u32, 0, imm as u32),
		Insn::Store { rt, rs, imm } => (7, 0, rs as u32, rt as u32, imm as u32),
		Insn::Beq { rs, rt, imm } => (8, 0, rs as u32, rt as u32, imm as u32),
		Insn::Bne { rs, rt, imm } => (9, 0, rs as u32, rt as u32, imm as u32),
		Insn::Jmp { imm } => (10, 0, 0, 0, imm as u32),
		Insn::Halt => (11, 0, 0, 0, 0),
	};
	(op << 26) | ((rd & 0xF) << 22) | ((rs & 0xF) << 18) | ((rt & 0xF) << 14) | (imm & 0x3FFF)
}

fn sign14(v: u32) -> i16 {
	let raw = (v & 0x3FFF) as i16;
	if raw & 0x2000 != 0 {
		raw - 0x4000
	} else {
		raw
	}
}

/// Decode a 32-bit word back into an instruction.
pub fn decode(word: u32) -> Insn {
	let op = (word >> 26) & 0x3F;
	let rd = ((word >> 22) & 0xF) as u8;
	let rs = ((word >> 18) & 0xF) as u8;
	let rt = ((word >> 14) & 0xF) as u8;
	let imm = sign14(word);
	match op {
		0 => Insn::LoadImm { rd, imm },
		1 => Insn::Add { rd, rs, rt },
		2 => Insn::Sub { rd, rs, rt },
		3 => Insn::And { rd, rs, rt },
		4 => Insn::Or { rd, rs, rt },
		5 => Insn::Xor { rd, rs, rt },
		6 => Insn::Load { rd, rs, imm },
		7 => Insn::Store { rt, rs, imm },
		8 => Insn::Beq { rs, rt, imm },
		9 => Insn::Bne { rs, rt, imm },
		10 => Insn::Jmp { imm },
		_ => Insn::Halt,
	}
}

/// The machine: registers, a program counter, memory, and a halt flag.
#[derive(Clone)]
pub struct Machine {
	pub regs: [i32; REGS],
	pub pc: usize,
	pub mem: [i32; MEM],
	pub halted: bool,
}

impl Default for Machine {
	fn default() -> Self {
		Self {
			regs: [0; REGS],
			pc: 0,
			mem: [0; MEM],
			halted: false,
		}
	}
}

impl Machine {
	pub fn new() -> Self {
		Self::default()
	}

	pub fn reg(&self, i: usize) -> i32 {
		self.regs[i]
	}

	/// Run a program of encoded words until a `Halt` or the end.
	pub fn run(&mut self, program: &[u32]) {
		while !self.halted && self.pc < program.len() {
			let insn = decode(program[self.pc]);
			self.step(insn);
		}
	}

	/// Execute a single instruction. Branches are relative to this instruction.
	pub fn step(&mut self, insn: Insn) {
		let here = self.pc as i32;
		self.pc += 1;
		match insn {
			Insn::LoadImm { rd, imm } => self.regs[rd as usize] = imm as i32,
			Insn::Add { rd, rs, rt } => {
				self.regs[rd as usize] = self.regs[rs as usize].wrapping_add(self.regs[rt as usize])
			}
			Insn::Sub { rd, rs, rt } => {
				self.regs[rd as usize] = self.regs[rs as usize].wrapping_sub(self.regs[rt as usize])
			}
			Insn::And { rd, rs, rt } => self.regs[rd as usize] = self.regs[rs as usize] & self.regs[rt as usize],
			Insn::Or { rd, rs, rt } => self.regs[rd as usize] = self.regs[rs as usize] | self.regs[rt as usize],
			Insn::Xor { rd, rs, rt } => self.regs[rd as usize] = self.regs[rs as usize] ^ self.regs[rt as usize],
			Insn::Load { rd, rs, imm } => {
				let addr = (self.regs[rs as usize] + imm as i32) as usize;
				self.regs[rd as usize] = self.mem[addr];
			}
			Insn::Store { rt, rs, imm } => {
				let addr = (self.regs[rs as usize] + imm as i32) as usize;
				self.mem[addr] = self.regs[rt as usize];
			}
			Insn::Beq { rs, rt, imm } => {
				if self.regs[rs as usize] == self.regs[rt as usize] {
					self.pc = (here + imm as i32) as usize;
				}
			}
			Insn::Bne { rs, rt, imm } => {
				if self.regs[rs as usize] != self.regs[rt as usize] {
					self.pc = (here + imm as i32) as usize;
				}
			}
			Insn::Jmp { imm } => self.pc = (here + imm as i32) as usize,
			Insn::Halt => self.halted = true,
		}
	}
}
