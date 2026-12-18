// Lab 03: number systems and arithmetic circuits, in C++.
//
// Bits do not know what they mean. Two's complement, fixed point, and the adder
// and multiplier structures are the conventions and circuits that turn a pattern
// into a number. Each layer here is small enough to check by hand.

#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <vector>

// A tiny assert that always runs, prints the failing expression, and stops.
#define CHECK(cond)                                                          \
	do {                                                                     \
		if (!(cond)) {                                                       \
			std::cerr << "check failed: " #cond << " (line " << __LINE__     \
			          << ")\n";                                              \
			std::exit(1);                                                    \
		}                                                                    \
	} while (0)

namespace {

// The low bits of a value, as a mask.
std::uint32_t mask(std::uint32_t bits) {
	return bits >= 32 ? 0xFFFFFFFFu : (1u << bits) - 1;
}

// Interpret the low bits of value as a two's complement signed integer.
std::int64_t sign_extend(std::uint32_t value, std::uint32_t bits) {
	std::int64_t v = static_cast<std::int64_t>(value & mask(bits));
	std::int64_t sign = std::int64_t{1} << (bits - 1);
	return (v & sign) != 0 ? v - (std::int64_t{1} << bits) : v;
}

// Two's complement negation within bits.
std::uint32_t negate(std::uint32_t value, std::uint32_t bits) {
	return (~value + 1) & mask(bits);
}

// Signed overflow for an add: both operands the same sign, result the other.
bool add_overflow(std::uint32_t a, std::uint32_t b, std::uint32_t bits) {
	std::uint32_t sum = (a + b) & mask(bits);
	std::int64_t sa = sign_extend(a, bits);
	std::int64_t sb = sign_extend(b, bits);
	std::int64_t ss = sign_extend(sum, bits);
	return ((sa >= 0) == (sb >= 0)) && ((ss >= 0) != (sa >= 0));
}

// Pack a real value into a fixed-point integer with frac_bits fractional bits.
std::int64_t to_fixed(double value, std::uint32_t frac_bits) {
	return std::llround(value * static_cast<double>(std::int64_t{1} << frac_bits));
}

// Unpack a fixed-point integer back to a real value.
double from_fixed(std::int64_t raw, std::uint32_t frac_bits) {
	return static_cast<double>(raw) / static_cast<double>(std::int64_t{1} << frac_bits);
}

// A ripple-carry adder: returns {sum, carry_out}.
std::pair<std::uint32_t, bool> ripple_add(std::uint32_t a, std::uint32_t b, std::uint32_t bits) {
	bool carry = false;
	std::uint32_t sum = 0;
	for (std::uint32_t i = 0; i < bits; ++i) {
		bool ai = ((a >> i) & 1) == 1;
		bool bi = ((b >> i) & 1) == 1;
		bool s = ai ^ bi ^ carry;
		carry = (ai && bi) || (bi && carry) || (ai && carry);
		if (s) sum |= 1u << i;
	}
	return {sum & mask(bits), carry};
}

// A carry-lookahead adder using the generate/propagate recurrence.
std::pair<std::uint32_t, bool> cla_add(std::uint32_t a, std::uint32_t b, std::uint32_t bits) {
	std::uint32_t m = mask(bits);
	std::uint32_t g = (a & m) & (b & m);
	std::uint32_t p = (a ^ b) & m;
	std::size_t n = bits;
	std::vector<bool> carry(n + 1, false);
	for (std::size_t i = 0; i < n; ++i) {
		bool gi = ((g >> i) & 1) == 1;
		bool pi = ((p >> i) & 1) == 1;
		carry[i + 1] = gi || (pi && carry[i]);
	}
	std::uint32_t sum = 0;
	for (std::size_t i = 0; i < n; ++i) {
		bool ai = ((a >> i) & 1) == 1;
		bool bi = ((b >> i) & 1) == 1;
		if (ai ^ bi ^ carry[i]) sum |= 1u << i;
	}
	return {sum & m, carry[n]};
}

// Equality of two fixed-width values, as a tree of XNORs collapsed to one flag.
bool eq(std::uint32_t a, std::uint32_t b, std::uint32_t bits) {
	return ((a ^ b) & mask(bits)) == 0;
}

// Signed less-than for fixed-width values.
bool signed_lt(std::uint32_t a, std::uint32_t b, std::uint32_t bits) {
	return sign_extend(a, bits) < sign_extend(b, bits);
}

// A shift-add multiplier, the structure an array multiplier implements.
std::uint64_t mul_shift_add(std::uint32_t a, std::uint32_t b) {
	std::uint64_t result = 0;
	std::uint32_t i = 0;
	while (b != 0) {
		if (b & 1) result += static_cast<std::uint64_t>(a) << i;
		b >>= 1;
		++i;
	}
	return result;
}

}  // namespace

int main() {
	// Sign-extension reads signed values.
	CHECK(sign_extend(0x7f, 8) == 127);
	CHECK(sign_extend(0x80, 8) == -128);
	CHECK(sign_extend(0xff, 8) == -1);
	std::cout << "sign-extend: ok\n";

	// Negate is the additive inverse.
	for (std::uint32_t x = 0; x < 256; ++x) {
		std::uint32_t n = negate(x, 8);
		CHECK(((x + n) & 0xff) == 0);
		if (x == 128) CHECK(n == 128);  // -128 is its own negation
	}
	std::cout << "negate: ok\n";

	// Overflow matches true overflow.
	for (std::uint32_t a = 0; a < 256; ++a) {
		for (std::uint32_t b = 0; b < 256; ++b) {
			std::int64_t true_sum = sign_extend(a, 8) + sign_extend(b, 8);
			bool overflows = true_sum < -128 || true_sum > 127;
			CHECK(add_overflow(a, b, 8) == overflows);
		}
	}
	std::cout << "overflow: ok\n";

	// Fixed point round-trips within resolution.
	for (std::int64_t raw = -2000; raw < 2000; ++raw) {
		CHECK(to_fixed(from_fixed(raw, 8), 8) == raw);
	}
	CHECK(to_fixed(0.001, 8) == 0);
	CHECK(to_fixed(0.004, 8) == 1);
	std::cout << "fixed point: ok\n";

	// Both adders agree with integer add.
	for (std::uint32_t a = 0; a < 1024; ++a) {
		for (std::uint32_t b = 0; b < 1024; ++b) {
			auto [sr, cr] = ripple_add(a, b, 12);
			auto [sc, cc] = cla_add(a, b, 12);
			CHECK(sr == sc);
			CHECK(cr == cc);
			CHECK(((a + b) & 0xfff) == sr);
			CHECK((a + b >= 4096) == cr);
		}
	}
	std::cout << "adders agree: ok\n";

	// The comparator orders signed values.
	CHECK(eq(5, 5, 8));
	CHECK(!eq(5, 6, 8));
	CHECK(signed_lt(0xff, 0x00, 8));  // -1 < 0
	CHECK(!signed_lt(0x01, 0x00, 8));
	std::cout << "comparator: ok\n";

	// The multiplier matches integer multiply.
	for (std::uint32_t a : {0u, 1u, 7u, 255u, 1000u, 65535u}) {
		for (std::uint32_t b : {0u, 1u, 3u, 255u, 4096u, 65535u}) {
			CHECK(mul_shift_add(a, b) == static_cast<std::uint64_t>(a) * b);
		}
	}
	std::cout << "multiplier: ok\n";

	std::cout << "all number systems checks passed\n";
	return 0;
}
