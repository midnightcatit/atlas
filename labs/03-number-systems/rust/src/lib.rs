//! Lab 03: number systems and arithmetic circuits.
//!
//! Bits do not know what they mean. Two's complement, fixed point, and the adder
//! and multiplier structures are the conventions and circuits that turn a pattern
//! into a number. Each layer here is small enough to check by hand, and the tests
//! pin them together.

/// The low `bits` of a value, as a mask.
pub fn mask(bits: u32) -> u32 {
	if bits >= 32 {
		u32::MAX
	} else {
		(1u32 << bits) - 1
	}
}

/// Interpret the low `bits` of `value` as a two's complement signed integer.
pub fn sign_extend(value: u32, bits: u32) -> i64 {
	let v = (value & mask(bits)) as i64;
	let sign = 1i64 << (bits - 1);
	if v & sign != 0 {
		v - (1i64 << bits)
	} else {
		v
	}
}

/// Two's complement negation within `bits`.
pub fn negate(value: u32, bits: u32) -> u32 {
	// Invert and add one, wrapping so the zero case does not overflow before the mask.
	(!value).wrapping_add(1) & mask(bits)
}

/// Signed overflow for an add: both operands the same sign, result the other.
pub fn add_overflow(a: u32, b: u32, bits: u32) -> bool {
	let sum = a.wrapping_add(b) & mask(bits);
	let sa = sign_extend(a, bits);
	let sb = sign_extend(b, bits);
	let ss = sign_extend(sum, bits);
	(sa >= 0) == (sb >= 0) && (ss >= 0) != (sa >= 0)
}

/// Pack a real value into a fixed-point integer with `frac_bits` fractional bits.
pub fn to_fixed(value: f64, frac_bits: u32) -> i64 {
	(value * (1i64 << frac_bits) as f64).round() as i64
}

/// Unpack a fixed-point integer back to a real value.
pub fn from_fixed(raw: i64, frac_bits: u32) -> f64 {
	raw as f64 / (1i64 << frac_bits) as f64
}

/// A ripple-carry adder: returns `(sum, carry_out)`.
pub fn ripple_add(a: u32, b: u32, bits: u32) -> (u32, bool) {
	let mut carry = false;
	let mut sum = 0u32;
	for i in 0..bits {
		let ai = (a >> i) & 1 == 1;
		let bi = (b >> i) & 1 == 1;
		let s = ai ^ bi ^ carry;
		carry = (ai & bi) | (bi & carry) | (ai & carry);
		if s {
			sum |= 1 << i;
		}
	}
	(sum & mask(bits), carry)
}

/// A carry-lookahead adder using the generate/propagate recurrence.
pub fn cla_add(a: u32, b: u32, bits: u32) -> (u32, bool) {
	let m = mask(bits);
	let g = (a & m) & (b & m);
	let p = (a ^ b) & m;
	let n = bits as usize;
	let mut carry = vec![false; n + 1];
	for i in 0..n {
		let gi = (g >> i) & 1 == 1;
		let pi = (p >> i) & 1 == 1;
		carry[i + 1] = gi || (pi && carry[i]);
	}
	let mut sum = 0u32;
	for i in 0..n {
		let ai = (a >> i) & 1 == 1;
		let bi = (b >> i) & 1 == 1;
		if ai ^ bi ^ carry[i] {
			sum |= 1 << i;
		}
	}
	(sum & m, carry[n])
}

/// Equality of two fixed-width values, as a tree of XNORs collapsed to one flag.
pub fn eq(a: u32, b: u32, bits: u32) -> bool {
	(a ^ b) & mask(bits) == 0
}

/// Signed less-than for fixed-width values.
pub fn signed_lt(a: u32, b: u32, bits: u32) -> bool {
	sign_extend(a, bits) < sign_extend(b, bits)
}

/// A shift-add multiplier, the structure an array multiplier implements.
pub fn mul_shift_add(a: u32, b: u32) -> u64 {
	let mut result = 0u64;
	let mut i = 0u32;
	let mut rest = b;
	while rest != 0 {
		if rest & 1 == 1 {
			result += (a as u64) << i;
		}
		rest >>= 1;
		i += 1;
	}
	result
}
