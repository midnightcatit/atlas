//! Each layer checked against the one below it, and the adder checked against
//! the machine's own integer arithmetic.

use bits_and_gates::*;

#[test]
fn nand_is_the_only_primitive() {
	for a in [false, true] {
		for b in [false, true] {
			assert_eq!(nand(a, b), !(a && b));
		}
	}
}

#[test]
fn built_gates_match_the_language_operators() {
	for a in [false, true] {
		for b in [false, true] {
			assert_eq!(not(a), !a);
			assert_eq!(and(a, b), a && b);
			assert_eq!(or(a, b), a || b);
			assert_eq!(xor(a, b), a ^ b);
		}
	}
}

#[test]
fn mux_selects_the_right_input() {
	for a in [false, true] {
		for b in [false, true] {
			assert_eq!(mux(false, a, b), a);
			assert_eq!(mux(true, a, b), b);
		}
	}
}

#[test]
fn full_adder_matches_bit_addition() {
	for a in [false, true] {
		for b in [false, true] {
			for cin in [false, true] {
				let (sum, cout) = full_adder(a, b, cin);
				let total = a as u8 + b as u8 + cin as u8;
				assert_eq!(sum, total & 1 == 1);
				assert_eq!(cout, total >= 2);
			}
		}
	}
}

#[test]
fn ripple_adder_matches_integer_addition() {
	for x in 0u64..=255 {
		for y in 0u64..=255 {
			let (sum, carry) = ripple_add(&to_bits(x, 8), &to_bits(y, 8));
			assert_eq!(from_bits(&sum) + ((carry as u64) << 8), x + y, "{x} + {y}");
		}
	}
}

#[test]
fn register_holds_a_byte_between_ticks() {
	let mut reg = Register8::new();
	assert_eq!(reg.tick(0xab), 0xab);
	assert_eq!(reg.value(), 0xab);
	assert_eq!(reg.tick(0x12), 0x12);
}

#[test]
fn machine_runs_a_program_to_halt() {
	let mut m = Machine::new();
	m.run(&[
		Insn::Load(5),
		Insn::Add(3),
		Insn::Xor(6),
		Insn::Sub(1),
		Insn::Halt,
	]);
	assert_eq!(m.acc(), 13);
	assert!(m.halted());
}
