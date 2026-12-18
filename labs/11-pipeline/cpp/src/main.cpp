// Lab 05: a five-stage pipeline and a two-bit branch predictor, in C++.
//
// The pipeline is the classic IF, ID, EX, MEM, WB, one instruction issued per
// cycle, with a choice of operand forwarding. It runs a small list of
// instructions and reports cycles, stalls, and CPI, so a data hazard shows up as
// cycles rather than as a sentence.

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <deque>
#include <iostream>
#include <optional>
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

// One instruction, described only by what matters for timing: the register it
// writes, the registers it reads, and whether it is a load. A load's result
// arrives at the end of the memory stage, one stage later than an arithmetic
// result, and that is the difference that survives forwarding.
struct Insn {
	const char* name;
	std::optional<std::uint8_t> dest;
	std::array<std::optional<std::uint8_t>, 2> srcs;
	bool is_load;

	bool reads(std::uint8_t reg) const {
		return (srcs[0] && *srcs[0] == reg) || (srcs[1] && *srcs[1] == reg);
	}
};

// An arithmetic or logic instruction that writes dest from a and b.
Insn alu(const char* name, std::uint8_t dest, std::uint8_t a, std::uint8_t b) {
	return {name, dest, {a, b}, false};
}

// A load that writes dest from the address in base.
Insn load(const char* name, std::uint8_t dest, std::uint8_t base) {
	return {name, dest, {base, std::nullopt}, true};
}

// A store that reads src and the address base, and writes no register.
Insn store(const char* name, std::uint8_t src, std::uint8_t base) {
	return {name, std::nullopt, {src, base}, false};
}

// The result of a run.
struct Timings {
	std::uint32_t cycles;
	std::uint32_t retired;
	std::uint32_t stalls;

	// Cycles per instruction: total cycles divided by instructions retired.
	double cpi() const {
		return static_cast<double>(cycles) / static_cast<double>(retired);
	}
};

bool writes_to(const Insn& producer, const Insn& consumer) {
	return producer.dest && consumer.reads(*producer.dest);
}

// Whether the consumer in ID must wait for a producer now in EX or MEM.
//
// With forwarding, an arithmetic result can be routed from EX straight to the
// consumer, so it never stalls; a load result is only ready after MEM, so a
// consumer one cycle behind a load still stalls. Without forwarding, the
// consumer waits until the producer reaches write-back.
bool hazard(const Insn& consumer, const Insn* ex, const Insn* mem, bool forwarding) {
	if (ex && writes_to(*ex, consumer)) {
		if (!forwarding || ex->is_load) return true;
	}
	if (mem && writes_to(*mem, consumer) && !forwarding) return true;
	return false;
}

// Run a program through the five-stage pipeline and report the timing.
//
// The stages are IF, ID, EX, MEM, WB. Each cycle every stage either advances an
// instruction or holds it: a stall freezes the front (IF and ID) and pushes a
// bubble into EX, which keeps the instruction order correct. The hazard is
// checked on the instruction in ID against the ones in EX and MEM.
Timings simulate(const std::vector<Insn>& program, bool forwarding) {
	std::array<std::optional<Insn>, 5> stage{};
	std::deque<Insn> queue(program.begin(), program.end());

	auto take = [&]() -> std::optional<Insn> {
		if (queue.empty()) return std::nullopt;
		Insn i = queue.front();
		queue.pop_front();
		return i;
	};

	// Prime IF with the first instruction, so cycle one already has work in the
	// pipe and the totals come out as instructions plus four.
	stage[0] = take();

	std::uint32_t cycles = 0, retired = 0, stalls = 0;

	for (;;) {
		bool empty = queue.empty();
		for (const auto& s : stage) empty = empty && !s.has_value();
		if (empty) break;
		++cycles;

		bool stalled = stage[1] ? hazard(*stage[1],
		                                 stage[2] ? &*stage[2] : nullptr,
		                                 stage[3] ? &*stage[3] : nullptr,
		                                 forwarding)
		                        : false;

		if (stage[4]) ++retired;

		// Advance WB <- MEM <- EX.
		stage[4] = stage[3];
		stage[3] = stage[2];

		if (stalled) {
			++stalls;
			stage[2] = std::nullopt;  // a bubble into execute, the front holds
		} else {
			stage[2] = stage[1];
			stage[1] = stage[0];
			stage[0] = take();
		}
	}

	return {cycles, retired, stalls};
}

// A chain where each instruction reads what the one before it wrote, starting
// with a load. The load-use hazard opens the first stall; the arithmetic hazards
// follow it.
std::vector<Insn> dependency_chain() {
	return {
		load("lw", 1, 2),
		alu("add", 3, 1, 4),
		alu("sub", 5, 3, 6),
		alu("and", 7, 5, 6),
		alu("or", 8, 7, 6),
	};
}

// Five independent instructions: no data hazards, so the run is the straight
// through speedup with no stalls.
std::vector<Insn> independent() {
	return {
		alu("add", 0, 10, 11),
		alu("sub", 1, 12, 13),
		alu("and", 2, 14, 15),
		alu("or", 3, 16, 17),
		alu("xor", 4, 18, 19),
	};
}

// Mispredictions a two-bit saturating counter makes on the outcomes. The counter
// starts weakly not taken (state 1) and steps one toward taken or not-taken per
// outcome, stopping at the ends.
std::uint32_t two_bit_misses(const std::vector<bool>& outcomes) {
	int state = 1;
	std::uint32_t misses = 0;
	for (bool taken : outcomes) {
		bool predicted = state >= 2;
		if (predicted != taken) ++misses;
		if (taken) {
			state = std::min(state + 1, 3);
		} else {
			state = std::max(state - 1, 0);
		}
	}
	return misses;
}

// Mispredictions a one-bit "last outcome" predictor makes, for comparison.
std::uint32_t one_bit_misses(const std::vector<bool>& outcomes) {
	bool last = false;
	std::uint32_t misses = 0;
	for (bool taken : outcomes) {
		if (last != taken) ++misses;
		last = taken;
	}
	return misses;
}

// A model CPI that folds in a branch penalty: each misprediction costs penalty
// cycles, on top of the pipeline cycles. A model, not a chip.
double cpi_with_branches(const Timings& base, std::uint32_t misses, std::uint32_t penalty) {
	return static_cast<double>(base.cycles + misses * penalty) /
	       static_cast<double>(base.retired);
}

}  // namespace

int main() {
	// Independent instructions cost no stalls.
	{
		Timings t = simulate(independent(), false);
		CHECK(t.cycles == 9);
		CHECK(t.retired == 5);
		CHECK(t.stalls == 0);
		CHECK(std::abs(t.cpi() - 1.8) < 1e-9);
	}
	std::cout << "independent: ok\n";

	// The load-use hazard stalls once with forwarding.
	{
		Timings t = simulate(dependency_chain(), true);
		CHECK(t.stalls == 1);
		CHECK(t.cycles == 10);
		CHECK(std::abs(t.cpi() - 2.0) < 1e-9);
	}
	std::cout << "load-use with forwarding: ok\n";

	// Forwarding beats no forwarding.
	{
		Timings fwd = simulate(dependency_chain(), true);
		Timings none = simulate(dependency_chain(), false);
		CHECK(none.stalls == 8);
		CHECK(none.cycles == 17);
		CHECK(fwd.cycles < none.cycles);
		CHECK(fwd.cpi() < none.cpi());
	}
	std::cout << "forwarding beats no forwarding: ok\n";

	// The two-bit predictor beats the one-bit on a loop-closing branch.
	{
		std::vector<bool> outcomes;
		for (int i = 0; i < 32; ++i) outcomes.push_back(i % 4 != 3);
		CHECK(two_bit_misses(outcomes) == 9);
		CHECK(one_bit_misses(outcomes) == 16);
		CHECK(two_bit_misses(outcomes) < one_bit_misses(outcomes));
	}
	std::cout << "two-bit predictor: ok\n";

	// A perfect predictor costs no cycles.
	{
		Timings base = simulate(independent(), true);
		double perfect = cpi_with_branches(base, 0, 2);
		CHECK(std::abs(perfect - base.cpi()) < 1e-9);
		std::vector<bool> outcomes;
		for (int i = 0; i < 32; ++i) outcomes.push_back(i % 4 != 3);
		double real = cpi_with_branches(base, two_bit_misses(outcomes), 2);
		CHECK(real > perfect);
	}
	std::cout << "perfect predictor: ok\n";

	std::cout << "all pipeline checks passed\n";
	return 0;
}
