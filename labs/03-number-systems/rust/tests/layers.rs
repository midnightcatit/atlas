//! Each layer checked against arithmetic it can be compared with directly.

use numbers::*;

#[test]
fn sign_extend_reads_signed_values() {
	assert_eq!(sign_extend(0x7f, 8), 127);
	assert_eq!(sign_extend(0x80, 8), -128);
	assert_eq!(sign_extend(0xff, 8), -1);
}

#[test]
fn negate_is_the_additive_inverse() {
	for x in 0u32..256 {
		let n = negate(x, 8);
		assert_eq!((x + n) & 0xff, 0, "negate({x})");
		// -128 is its own negation.
		if x == 128 {
			assert_eq!(n, 128);
		}
	}
}

#[test]
fn overflow_matches_true_overflow() {
	for a in 0u32..256 {
		for b in 0u32..256 {
			let true_sum = sign_extend(a, 8) + sign_extend(b, 8);
			let overflows = !(-128..=127).contains(&true_sum);
			assert_eq!(add_overflow(a, b, 8), overflows, "{a} + {b}");
		}
	}
}

#[test]
fn fixed_point_round_trips_within_resolution() {
	for raw in -2000i64..2000 {
		let value = from_fixed(raw, 8);
		assert_eq!(to_fixed(value, 8), raw);
	}
	// The resolution floor is 2^-8.
	assert_eq!(to_fixed(0.001, 8), 0);
	assert_eq!(to_fixed(0.004, 8), 1);
}

#[test]
fn both_adders_agree_with_integer_add() {
	for a in 0u32..1024 {
		for b in 0u32..1024 {
			let (sr, cr) = ripple_add(a, b, 12);
			let (sc, cc) = cla_add(a, b, 12);
			assert_eq!(sr, sc, "sum {a}+{b}");
			assert_eq!(cr, cc, "carry {a}+{b}");
			assert_eq!((a + b) & 0xfff, sr);
			assert_eq!(a + b >= 4096, cr);
		}
	}
}

#[test]
fn comparator_orders_signed_values() {
	assert!(eq(5, 5, 8));
	assert!(!eq(5, 6, 8));
	assert!(signed_lt(0xff, 0x00, 8)); // -1 < 0
	assert!(!signed_lt(0x01, 0x00, 8));
}

#[test]
fn multiplier_matches_integer_multiply() {
	for a in [0u32, 1, 7, 255, 1000, 65535] {
		for b in [0u32, 1, 3, 255, 4096, 65535] {
			assert_eq!(mul_shift_add(a, b), a as u64 * b as u64, "{a} * {b}");
		}
	}
}
