// Lab 04: a small instruction set, encoded and executed, in C++.
//
// An instruction is a 32-bit word: opcode (6) | rd (4) | rs (4) | rt (4) | imm
// (14). The opcode says how to read the rest, which is the whole idea of an
// instruction format. Encode, decode, then run the machine and check the result.

#include <array>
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

constexpr std::size_t REGS = 8;
constexpr std::size_t MEM = 256;

// The instruction set. Immediates are signed, and branches are relative to the
// branch instruction itself.
enum class Op { LoadImm, Add, Sub, And, Or, Xor, Load, Store, Beq, Bne, Jmp, Halt };

struct Insn {
	Op op;
	std::uint8_t rd = 0;
	std::uint8_t rs = 0;
	std::uint8_t rt = 0;
	std::int16_t imm = 0;

	bool operator==(const Insn& o) const {
		return op == o.op && rd == o.rd && rs == o.rs && rt == o.rt && imm == o.imm;
	}
};

// Encode an instruction into its 32-bit word.
std::uint32_t encode(const Insn& i) {
	std::uint32_t op = 0, rd = 0, rs = 0, rt = 0, imm = 0;
	switch (i.op) {
		case Op::LoadImm: op = 0; rd = i.rd; imm = static_cast<std::uint32_t>(i.imm); break;
		case Op::Add: op = 1; rd = i.rd; rs = i.rs; rt = i.rt; break;
		case Op::Sub: op = 2; rd = i.rd; rs = i.rs; rt = i.rt; break;
		case Op::And: op = 3; rd = i.rd; rs = i.rs; rt = i.rt; break;
		case Op::Or:  op = 4; rd = i.rd; rs = i.rs; rt = i.rt; break;
		case Op::Xor: op = 5; rd = i.rd; rs = i.rs; rt = i.rt; break;
		case Op::Load:  op = 6; rd = i.rd; rs = i.rs; imm = static_cast<std::uint32_t>(i.imm); break;
		case Op::Store: op = 7; rs = i.rs; rt = i.rt; imm = static_cast<std::uint32_t>(i.imm); break;
		case Op::Beq: op = 8; rs = i.rs; rt = i.rt; imm = static_cast<std::uint32_t>(i.imm); break;
		case Op::Bne: op = 9; rs = i.rs; rt = i.rt; imm = static_cast<std::uint32_t>(i.imm); break;
		case Op::Jmp: op = 10; imm = static_cast<std::uint32_t>(i.imm); break;
		case Op::Halt: op = 11; break;
	}
	return (op << 26) | ((rd & 0xF) << 22) | ((rs & 0xF) << 18) | ((rt & 0xF) << 14) |
	       (imm & 0x3FFF);
}

std::int16_t sign14(std::uint32_t v) {
	std::int16_t raw = static_cast<std::int16_t>(v & 0x3FFF);
	return (raw & 0x2000) != 0 ? static_cast<std::int16_t>(raw - 0x4000) : raw;
}

// Decode a 32-bit word back into an instruction.
Insn decode(std::uint32_t word) {
	std::uint32_t op = (word >> 26) & 0x3F;
	std::uint8_t rd = static_cast<std::uint8_t>((word >> 22) & 0xF);
	std::uint8_t rs = static_cast<std::uint8_t>((word >> 18) & 0xF);
	std::uint8_t rt = static_cast<std::uint8_t>((word >> 14) & 0xF);
	std::int16_t imm = sign14(word);
	switch (op) {
		case 0: return {Op::LoadImm, rd, 0, 0, imm};
		case 1: return {Op::Add, rd, rs, rt, 0};
		case 2: return {Op::Sub, rd, rs, rt, 0};
		case 3: return {Op::And, rd, rs, rt, 0};
		case 4: return {Op::Or, rd, rs, rt, 0};
		case 5: return {Op::Xor, rd, rs, rt, 0};
		case 6: return {Op::Load, rd, rs, 0, imm};
		case 7: return {Op::Store, 0, rs, rt, imm};
		case 8: return {Op::Beq, 0, rs, rt, imm};
		case 9: return {Op::Bne, 0, rs, rt, imm};
		case 10: return {Op::Jmp, 0, 0, 0, imm};
		default: return {Op::Halt, 0, 0, 0, 0};
	}
}

// The machine: registers, a program counter, memory, and a halt flag.
struct Machine {
	std::array<std::int32_t, REGS> regs{};
	std::size_t pc = 0;
	std::array<std::int32_t, MEM> mem{};
	bool halted = false;

	std::int32_t reg(std::size_t i) const { return regs[i]; }

	void run(const std::vector<std::uint32_t>& program) {
		while (!halted && pc < program.size()) step(decode(program[pc]));
	}

	// Execute a single instruction. Branches are relative to this instruction.
	void step(Insn insn) {
		std::int32_t here = static_cast<std::int32_t>(pc);
		++pc;
		switch (insn.op) {
			case Op::LoadImm: regs[insn.rd] = insn.imm; break;
			case Op::Add: regs[insn.rd] = regs[insn.rs] + regs[insn.rt]; break;
			case Op::Sub: regs[insn.rd] = regs[insn.rs] - regs[insn.rt]; break;
			case Op::And: regs[insn.rd] = regs[insn.rs] & regs[insn.rt]; break;
			case Op::Or:  regs[insn.rd] = regs[insn.rs] | regs[insn.rt]; break;
			case Op::Xor: regs[insn.rd] = regs[insn.rs] ^ regs[insn.rt]; break;
			case Op::Load: {
				std::size_t addr = static_cast<std::size_t>(regs[insn.rs] + insn.imm);
				regs[insn.rd] = mem[addr];
				break;
			}
			case Op::Store: {
				std::size_t addr = static_cast<std::size_t>(regs[insn.rs] + insn.imm);
				mem[addr] = regs[insn.rt];
				break;
			}
			case Op::Beq:
				if (regs[insn.rs] == regs[insn.rt]) pc = static_cast<std::size_t>(here + insn.imm);
				break;
			case Op::Bne:
				if (regs[insn.rs] != regs[insn.rt]) pc = static_cast<std::size_t>(here + insn.imm);
				break;
			case Op::Jmp: pc = static_cast<std::size_t>(here + insn.imm); break;
			case Op::Halt: halted = true; break;
		}
	}
};

std::vector<std::uint32_t> asm_(const std::vector<Insn>& insns) {
	std::vector<std::uint32_t> out;
	out.reserve(insns.size());
	for (const Insn& i : insns) out.push_back(encode(i));
	return out;
}

}  // namespace

int main() {
	// Encode and decode round-trip.
	{
		std::vector<Insn> program = {
			{Op::LoadImm, 0, 0, 0, 42},
			{Op::Add, 1, 2, 3, 0},
			{Op::Sub, 4, 5, 6, 0},
			{Op::Load, 7, 1, 0, -8},
			{Op::Store, 0, 2, 3, 100},
			{Op::Beq, 0, 0, 1, -3},
			{Op::Bne, 0, 0, 1, 7},
			{Op::Jmp, 0, 0, 0, 12},
			{Op::Halt, 0, 0, 0, 0},
		};
		for (const Insn& i : program) CHECK(decode(encode(i)) == i);
	}
	std::cout << "encode/decode round-trip: ok\n";

	// Immediates sign-extend.
	{
		Insn neg{Op::LoadImm, 0, 0, 0, -1};
		CHECK(decode(encode(neg)) == neg);
		Machine m;
		m.run(asm_({neg, {Op::Halt, 0, 0, 0, 0}}));
		CHECK(m.reg(0) == -1);
	}
	std::cout << "immediate sign-extends: ok\n";

	// A loop sums one to ten.
	{
		std::vector<std::uint32_t> program = asm_({
			{Op::LoadImm, 0, 0, 0, 0},
			{Op::LoadImm, 1, 0, 0, 10},
			{Op::Add, 0, 0, 1, 0},
			{Op::LoadImm, 2, 0, 0, 1},
			{Op::Sub, 1, 1, 2, 0},
			{Op::LoadImm, 3, 0, 0, 0},
			{Op::Bne, 0, 1, 3, -4},  // back to index 2
			{Op::Halt, 0, 0, 0, 0},
		});
		Machine m;
		m.run(program);
		CHECK(m.reg(0) == 55);
	}
	std::cout << "loop sums one to ten: ok\n";

	// Store then load round-trips through memory.
	{
		std::vector<std::uint32_t> program = asm_({
			{Op::LoadImm, 0, 0, 0, 42},
			{Op::LoadImm, 1, 0, 0, 5},
			{Op::Store, 0, 1, 0, 0},
			{Op::Load, 2, 1, 0, 0},
			{Op::Halt, 0, 0, 0, 0},
		});
		Machine m;
		m.run(program);
		CHECK(m.reg(2) == 42);
		CHECK(m.mem[5] == 42);
	}
	std::cout << "store then load: ok\n";

	// A conditional branch skips a store.
	{
		std::vector<std::uint32_t> program = asm_({
			{Op::LoadImm, 0, 0, 0, 1},
			{Op::LoadImm, 1, 0, 0, 2},
			{Op::Beq, 0, 0, 1, 2},  // not taken
			{Op::LoadImm, 2, 0, 0, 9},
			{Op::Store, 0, 0, 2, -1},  // mem[0] = 9
			{Op::Halt, 0, 0, 0, 0},
		});
		Machine m;
		m.run(program);
		CHECK(m.mem[0] == 9);
	}
	std::cout << "conditional branch: ok\n";

	std::cout << "all instruction set checks passed\n";
	return 0;
}
