// Lab 02: sequential logic, in C++.
//
// Feedback is memory, and the clock says when that memory updates. Each cell is
// built from the one below it and driven explicitly, so the timing is visible in
// the code rather than hidden in a simulator.

#include <algorithm>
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

// A set-reset latch: two cross-coupled gates with a hold state.
struct SrLatch {
	bool q = false;

	// Set, reset, or hold. Driving both at once is the forbidden state and is
	// ignored, matching real cross-coupled NAND behavior.
	void drive(bool set, bool reset) {
		if (set && !reset) {
			q = true;
		} else if (!set && reset) {
			q = false;
		}
	}
};

// A level-sensitive D latch: transparent while enabled, holding otherwise.
struct DLatch {
	bool q = false;

	bool tick(bool enable, bool d) {
		if (enable) q = d;
		return q;
	}
};

// An edge-triggered D flip-flop: samples d only on a rising clock edge.
struct Dff {
	bool q = false;
	bool prev_clk = false;

	bool tick(bool clk, bool d) {
		if (!prev_clk && clk) q = d;
		prev_clk = clk;
		return q;
	}
};

// Eight edge-triggered flip-flops sharing a clock: a byte register.
struct Register8 {
	Dff flops[8];

	std::uint8_t value() const {
		std::uint8_t v = 0;
		for (int i = 0; i < 8; ++i) {
			if (flops[i].q) v |= static_cast<std::uint8_t>(1u << i);
		}
		return v;
	}

	std::uint8_t tick(bool clk, std::uint8_t value) {
		for (int i = 0; i < 8; ++i) flops[i].tick(clk, ((value >> i) & 1) == 1);
		return this->value();
	}
};

// A chain of flip-flops that carries an outside signal into the local clock.
class Synchronizer {
  public:
	explicit Synchronizer(std::size_t depth) : stages_(std::max<std::size_t>(depth, 1), false) {}

	// Shift a fresh sample in and return the value that reached the end.
	bool push(bool input) {
		for (std::size_t i = stages_.size(); i-- > 1;) stages_[i] = stages_[i - 1];
		stages_[0] = input;
		return settled();
	}

	bool settled() const { return stages_.empty() ? false : stages_.back(); }

  private:
	std::vector<bool> stages_;
};

// The states of a detector for the input sequence 101.
enum class DetState { S0, S1, S2, S3 };

// A Moore-style sequence detector: the output is high the cycle after 101.
struct SeqDetector {
	DetState state = DetState::S0;

	// Feed one input bit and return this cycle's output.
	bool step(bool input) {
		DetState next;
		bool out;
		switch (state) {
			case DetState::S0: next = input ? DetState::S1 : DetState::S0; out = false; break;
			case DetState::S1: next = input ? DetState::S1 : DetState::S2; out = false; break;
			case DetState::S2:
				if (input) {
					next = DetState::S3;
					out = true;
				} else {
					next = DetState::S0;
					out = false;
				}
				break;
			default:  // S3
				next = input ? DetState::S1 : DetState::S2;
				out = false;
				break;
		}
		state = next;
		return out;
	}
};

}  // namespace

int main() {
	// The SR latch holds its value.
	{
		SrLatch latch;
		latch.drive(true, false);
		CHECK(latch.q);
		latch.drive(false, false);  // held
		CHECK(latch.q);
		latch.drive(false, true);
		CHECK(!latch.q);
	}
	std::cout << "sr latch: ok\n";

	// The D latch is transparent while enabled.
	{
		DLatch latch;
		CHECK(latch.tick(true, true));
		CHECK(!latch.tick(true, false));
		CHECK(!latch.tick(false, true));  // closed: the input is ignored
	}
	std::cout << "d latch: ok\n";

	// The flip-flop samples only on the rising edge.
	{
		Dff ff;
		CHECK(!ff.tick(false, true));  // clock low, no edge
		CHECK(ff.tick(true, true));    // rising edge captures 1
		CHECK(ff.tick(true, false));   // clock high, no edge, holds
		CHECK(ff.tick(false, false));  // falling edge, holds
		CHECK(!ff.tick(true, false));  // next rising edge captures 0
	}
	std::cout << "flip-flop: ok\n";

	// The register captures a byte on the edge.
	{
		Register8 reg;
		reg.tick(false, 0xab);  // no edge yet
		CHECK(reg.value() == 0x00);
		reg.tick(true, 0xab);
		CHECK(reg.value() == 0xab);
		reg.tick(false, 0x12);
		CHECK(reg.value() == 0xab);  // held through the low phase
	}
	std::cout << "register: ok\n";

	// The synchronizer delays by its depth.
	{
		Synchronizer sync(2);
		CHECK(!sync.push(true));   // stage 1
		CHECK(sync.push(true));    // reaches stage 2
		CHECK(sync.push(false));   // stage 1 drops, stage 2 still high
		CHECK(!sync.push(false));
	}
	std::cout << "synchronizer: ok\n";

	// The sequence detector finds 101.
	{
		SeqDetector det;
		std::vector<bool> input = {true, false, true, true, false, true};
		std::vector<bool> out;
		for (bool b : input) out.push_back(det.step(b));
		CHECK(out == (std::vector<bool>{false, false, true, false, false, true}));
	}
	std::cout << "sequence detector: ok\n";

	std::cout << "all sequential logic checks passed\n";
	return 0;
}
