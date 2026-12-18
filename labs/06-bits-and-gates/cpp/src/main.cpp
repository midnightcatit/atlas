// Lab 00: bits and gates, in C++.
//
// Everything is built from one primitive, nand, the way a standard-cell library
// is built from a handful of characterized cells. Each layer is defined only in
// terms of the layer below it, so the checks can pin one to the next and a
// mistake at the bottom cannot hide at the top.

#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <utility>
#include <vector>

// A tiny assert that always runs, prints the failing expression, and stops. It
// mirrors the Rust test asserts, which also abort on the first failure.
#define CHECK(cond)                                                          \
	do {                                                                     \
		if (!(cond)) {                                                       \
			std::cerr << "check failed: " #cond << " (line " << __LINE__     \
			          << ")\n";                                              \
			std::exit(1);                                                    \
		}                                                                    \
	} while (0)

namespace {

// NAND is false only when both inputs are true.
bool nand(bool a, bool b) { return !(a && b); }

bool lnot(bool a) { return nand(a, a); }
bool land(bool a, bool b) { return lnot(nand(a, b)); }
bool lor(bool a, bool b) { return nand(lnot(a), lnot(b)); }

// XOR, built from four NANDs the standard way.
bool lxor(bool a, bool b) {
	return nand(nand(a, nand(a, b)), nand(b, nand(a, b)));
}

// A 2:1 multiplexer: passes a when sel is false, b when true.
bool mux(bool sel, bool a, bool b) {
	return lor(land(lnot(sel), a), land(sel, b));
}

// A full adder: returns {sum, carry_out}.
std::pair<bool, bool> full_adder(bool a, bool b, bool cin) {
	return {
		lxor(lxor(a, b), cin),
		lor(land(a, b), lor(land(b, cin), land(a, cin))),
	};
}

// Ripple-carry add of two equal-width vectors, least significant bit first.
std::pair<std::vector<bool>, bool> ripple_add(const std::vector<bool>& a,
                                              const std::vector<bool>& b) {
	CHECK(a.size() == b.size());
	bool carry = false;
	std::vector<bool> sum;
	sum.reserve(a.size());
	for (std::size_t i = 0; i < a.size(); ++i) {
		auto [s, c] = full_adder(a[i], b[i], carry);
		sum.push_back(s);
		carry = c;
	}
	return {sum, carry};
}

// An unsigned value as a fixed-width bit vector, least significant bit first.
std::vector<bool> to_bits(std::uint64_t value, std::size_t width) {
	std::vector<bool> out;
	out.reserve(width);
	for (std::size_t i = 0; i < width; ++i) {
		out.push_back((value & 1) == 1);
		value >>= 1;
	}
	return out;
}

// A bit vector, least significant bit first, as an unsigned value.
std::uint64_t from_bits(const std::vector<bool>& bits) {
	std::uint64_t value = 0;
	for (std::size_t i = 0; i < bits.size(); ++i) {
		if (bits[i]) value |= std::uint64_t{1} << i;
	}
	return value;
}

// A D flip-flop: samples d on an edge and holds it.
struct Dff {
	bool q = false;
	bool tick(bool d) {
		q = d;
		return q;
	}
};

// Eight D flip-flops sharing a clock: a byte register.
struct Register8 {
	Dff flops[8];

	std::uint8_t tick(std::uint8_t value) {
		for (int i = 0; i < 8; ++i) flops[i].tick(((value >> i) & 1) == 1);
		return this->value();
	}

	std::uint8_t value() const {
		std::uint8_t v = 0;
		for (int i = 0; i < 8; ++i) {
			if (flops[i].q) v |= static_cast<std::uint8_t>(1u << i);
		}
		return v;
	}
};

// The toy machine's instruction set. Each opcode acts on the accumulator.
enum class Op { Load, Add, Sub, Xor, Halt };

struct Insn {
	Op op;
	std::uint8_t v = 0;
};

// A minimal accumulator machine: one register, a program counter, a halt flag.
struct Machine {
	std::uint8_t acc = 0;
	std::size_t pc = 0;
	bool halted = false;

	void step(Insn insn) {
		++pc;
		switch (insn.op) {
			case Op::Load: acc = insn.v; break;
			case Op::Add:  acc = static_cast<std::uint8_t>(acc + insn.v); break;
			case Op::Sub:  acc = static_cast<std::uint8_t>(acc - insn.v); break;
			case Op::Xor:  acc ^= insn.v; break;
			case Op::Halt: halted = true; break;
		}
	}

	void run(const std::vector<Insn>& program) {
		while (!halted && pc < program.size()) step(program[pc]);
	}
};

}  // namespace

int main() {
	// nand is the only primitive.
	for (bool a : {false, true}) {
		for (bool b : {false, true}) CHECK(nand(a, b) == !(a && b));
	}
	std::cout << "nand: ok\n";

	// The built gates match the language operators.
	for (bool a : {false, true}) {
		for (bool b : {false, true}) {
			CHECK(lnot(a) == !a);
			CHECK(land(a, b) == (a && b));
			CHECK(lor(a, b) == (a || b));
			CHECK(lxor(a, b) == (a != b));
		}
	}
	std::cout << "gates: ok\n";

	// mux selects the right input.
	for (bool a : {false, true}) {
		for (bool b : {false, true}) {
			CHECK(mux(false, a, b) == a);
			CHECK(mux(true, a, b) == b);
		}
	}
	std::cout << "mux: ok\n";

	// The full adder matches bit addition.
	for (bool a : {false, true}) {
		for (bool b : {false, true}) {
			for (bool cin : {false, true}) {
				auto [sum, cout] = full_adder(a, b, cin);
				int total = int(a) + int(b) + int(cin);
				CHECK(sum == ((total & 1) == 1));
				CHECK(cout == (total >= 2));
			}
		}
	}
	std::cout << "full adder: ok\n";

	// The ripple adder matches integer addition over every byte pair.
	for (std::uint64_t x = 0; x <= 255; ++x) {
		for (std::uint64_t y = 0; y <= 255; ++y) {
			auto [sum, carry] = ripple_add(to_bits(x, 8), to_bits(y, 8));
			CHECK(from_bits(sum) + (std::uint64_t(carry) << 8) == x + y);
		}
	}
	std::cout << "ripple adder: ok\n";

	// The register holds a byte between ticks.
	{
		Register8 reg;
		CHECK(reg.tick(0xab) == 0xab);
		CHECK(reg.value() == 0xab);
		CHECK(reg.tick(0x12) == 0x12);
	}
	std::cout << "register: ok\n";

	// The machine runs a program to halt.
	{
		Machine m;
		m.run({{Op::Load, 5}, {Op::Add, 3}, {Op::Xor, 6}, {Op::Sub, 1}, {Op::Halt, 0}});
		CHECK(m.acc == 13);
		CHECK(m.halted);
	}
	std::cout << "machine: ok\n";

	std::cout << "all bits and gates checks passed\n";
	return 0;
}
