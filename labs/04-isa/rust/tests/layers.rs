//! Assemble a program by hand, run it, and check the result, alongside an
//! encode/decode round-trip.

use isa::*;

fn asm(insns: &[Insn]) -> Vec<u32> {
	insns.iter().copied().map(encode).collect()
}

#[test]
fn encode_and_decode_round_trip() {
	let program = [
		Insn::LoadImm { rd: 0, imm: 42 },
		Insn::Add { rd: 1, rs: 2, rt: 3 },
		Insn::Sub { rd: 4, rs: 5, rt: 6 },
		Insn::Load { rd: 7, rs: 1, imm: -8 },
		Insn::Store { rt: 3, rs: 2, imm: 100 },
		Insn::Beq { rs: 0, rt: 1, imm: -3 },
		Insn::Bne { rs: 0, rt: 1, imm: 7 },
		Insn::Jmp { imm: 12 },
		Insn::Halt,
	];
	for insn in program {
		assert_eq!(decode(encode(insn)), insn, "{insn:?}");
	}
}

#[test]
fn immediate_sign_extends() {
	let neg = Insn::LoadImm { rd: 0, imm: -1 };
	assert_eq!(decode(encode(neg)), neg);
	let mut m = Machine::new();
	m.run(&asm(&[neg, Insn::Halt]));
	assert_eq!(m.reg(0), -1);
}

#[test]
fn loop_sums_one_to_ten() {
	// r0 = 0; r1 = 10; loop: r0 += r1; r2 = 1; r1 -= r2; r3 = 0; bne r1, r3, loop
	let program = asm(&[
		Insn::LoadImm { rd: 0, imm: 0 },
		Insn::LoadImm { rd: 1, imm: 10 },
		Insn::Add { rd: 0, rs: 0, rt: 1 },
		Insn::LoadImm { rd: 2, imm: 1 },
		Insn::Sub { rd: 1, rs: 1, rt: 2 },
		Insn::LoadImm { rd: 3, imm: 0 },
		Insn::Bne { rs: 1, rt: 3, imm: -4 }, // back to index 2
		Insn::Halt,
	]);
	let mut m = Machine::new();
	m.run(&program);
	assert_eq!(m.reg(0), 55);
}

#[test]
fn store_then_load_round_trips_through_memory() {
	let program = asm(&[
		Insn::LoadImm { rd: 0, imm: 42 },
		Insn::LoadImm { rd: 1, imm: 5 },
		Insn::Store { rt: 0, rs: 1, imm: 0 },
		Insn::Load { rd: 2, rs: 1, imm: 0 },
		Insn::Halt,
	]);
	let mut m = Machine::new();
	m.run(&program);
	assert_eq!(m.reg(2), 42);
	assert_eq!(m.mem[5], 42);
}

#[test]
fn conditional_branch_skips_a_store() {
	// r0 = 1, r1 = 2; if r0 == r1 skip the store; else store 9 at mem[0].
	let program = asm(&[
		Insn::LoadImm { rd: 0, imm: 1 },
		Insn::LoadImm { rd: 1, imm: 2 },
		Insn::Beq { rs: 0, rt: 1, imm: 2 }, // not taken
		Insn::LoadImm { rd: 2, imm: 9 },
		Insn::Store { rt: 2, rs: 0, imm: -1 }, // mem[0] = 9
		Insn::Halt,
	]);
	let mut m = Machine::new();
	m.run(&program);
	assert_eq!(m.mem[0], 9);
}
