// Lab 09: a tiny round-robin scheduler and a syscall-cost model, in C++.
//
// The scheduler runs one core and a fixed time quantum. Each ready task takes the
// quantum in turn, works for at most its remaining time, and either finishes or
// goes back to the end of the line. The cost model charges a crossing for each
// system call and a switch for each call that blocks, so the difference between a
// loop that stays in user space and one that calls out is a number.

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <optional>
#include <utility>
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

// What a task is doing right now.
enum class State { Ready, Blocked, Done };

// One runnable unit: an id, how much work it has left, and its state.
struct Task {
	std::uint32_t id;
	std::uint64_t remaining;
	State state;
};

// A round-robin scheduler over one core.
class Scheduler {
  public:
	// Build a scheduler from a quantum and the initial work of each task.
	Scheduler(std::uint64_t quantum, const std::vector<std::uint64_t>& work)
	    : quantum(quantum) {
		CHECK(quantum >= 1);
		for (std::size_t i = 0; i < work.size(); ++i) {
			tasks.push_back({static_cast<std::uint32_t>(i), work[i],
			                 work[i] == 0 ? State::Done : State::Ready});
		}
	}

	// Run one slice: pick the next ready task, let it work, and advance the clock
	// by a full quantum, because the slice is spent whether the task used it all
	// or not. Returns the task id and how much work it actually did.
	std::optional<std::pair<std::uint32_t, std::uint64_t>> step() {
		auto i = next_ready();
		if (!i) return std::nullopt;
		std::size_t idx = *i;
		std::uint64_t ran = std::min(tasks[idx].remaining, quantum);
		tasks[idx].remaining -= ran;
		if (tasks[idx].remaining == 0) tasks[idx].state = State::Done;
		clock += quantum;
		cursor = (idx + 1) % tasks.size();
		return std::make_pair(tasks[idx].id, ran);
	}

	// Run until no ready task remains, recording every slice in order.
	std::vector<std::pair<std::uint32_t, std::uint64_t>> run() {
		std::vector<std::pair<std::uint32_t, std::uint64_t>> out;
		while (auto slice = step()) out.push_back(*slice);
		return out;
	}

	// Mark a task blocked, as a blocking syscall would.
	void block(std::uint32_t id) {
		for (Task& t : tasks) {
			if (t.id == id && t.state == State::Ready) t.state = State::Blocked;
		}
	}

	// Mark a blocked task ready again, as a completed syscall would.
	void unblock(std::uint32_t id) {
		for (Task& t : tasks) {
			if (t.id == id && t.state == State::Blocked) t.state = State::Ready;
		}
	}

	bool finished() const {
		for (const Task& t : tasks) {
			if (t.state != State::Done) return false;
		}
		return true;
	}

	std::uint64_t ticks() const { return clock; }

	std::uint64_t quantum;
	std::uint64_t clock = 0;
	std::vector<Task> tasks;

  private:
	// The next ready task at or after the cursor, or none when nothing can run. A
	// blocked task is skipped, which is how one task waiting on the kernel lets
	// the others keep the core.
	std::optional<std::size_t> next_ready() const {
		std::size_t n = tasks.size();
		if (n == 0) return std::nullopt;
		for (std::size_t off = 0; off < n; ++off) {
			std::size_t i = (cursor + off) % n;
			if (tasks[i].state == State::Ready) return i;
		}
		return std::nullopt;
	}

	std::size_t cursor = 0;
};

// The cost of crossing the kernel boundary, in cycles.
struct Costs {
	std::uint64_t entry;
	std::uint64_t exit;
	std::uint64_t switch_;

	// A syscall that returns to the same thread pays the entry and the exit.
	std::uint64_t crossing() const { return entry + exit; }

	// Total cost of calls non-blocking syscalls.
	std::uint64_t nonblocking(std::uint64_t calls) const { return calls * crossing(); }

	// Total cost of calls syscalls that block, so a switch runs on top.
	std::uint64_t blocking(std::uint64_t calls) const {
		return calls * (crossing() + switch_);
	}
};

// Cycles for a loop that never crosses into the kernel.
std::uint64_t user_only(std::uint64_t iterations, std::uint64_t work_per_iteration) {
	return iterations * work_per_iteration;
}

// Cycles for the same loop with calls syscalls, blocks of which block.
std::uint64_t with_calls(std::uint64_t iterations, std::uint64_t work_per_iteration,
                         std::uint64_t calls, std::uint64_t blocks, Costs costs) {
	CHECK(blocks <= calls);
	return user_only(iterations, work_per_iteration) +
	       costs.nonblocking(calls - blocks) + costs.blocking(blocks);
}

// How many times slower the crossing loop is than the pure user loop.
double slowdown(std::uint64_t iterations, std::uint64_t work_per_iteration,
                std::uint64_t calls, std::uint64_t blocks, Costs costs) {
	std::uint64_t base = user_only(iterations, work_per_iteration);
	if (base == 0) return 0.0;
	return static_cast<double>(with_calls(iterations, work_per_iteration, calls, blocks, costs)) /
	       static_cast<double>(base);
}

}  // namespace

int main() {
	// Round-robin interleaves tasks by the quantum.
	{
		Scheduler s(2, {3, 3, 3});
		std::vector<std::pair<std::uint32_t, std::uint64_t>> schedule = s.run();
		std::vector<std::pair<std::uint32_t, std::uint64_t>> expected = {
			{0, 2}, {1, 2}, {2, 2}, {0, 1}, {1, 1}, {2, 1}};
		CHECK(schedule == expected);
		CHECK(s.ticks() == 12);
		CHECK(s.finished());
	}
	std::cout << "round robin interleaves: ok\n";

	// A larger quantum removes the interleaving.
	{
		Scheduler coarse(4, {4, 4});
		std::vector<std::pair<std::uint32_t, std::uint64_t>> expected_coarse = {{0, 4}, {1, 4}};
		CHECK(coarse.run() == expected_coarse);

		Scheduler fine(1, {4, 4});
		std::vector<std::pair<std::uint32_t, std::uint64_t>> expected_fine = {
			{0, 1}, {1, 1}, {0, 1}, {1, 1}, {0, 1}, {1, 1}, {0, 1}, {1, 1}};
		CHECK(fine.run() == expected_fine);
	}
	std::cout << "quantum sets granularity: ok\n";

	// A blocked task is skipped until it is ready.
	{
		Scheduler s(2, {4, 4});
		s.block(1);
		CHECK(s.tasks[1].state == State::Blocked);

		CHECK(s.step() == std::make_optional(std::make_pair(0u, 2ull)));
		CHECK(s.step() == std::make_optional(std::make_pair(0u, 2ull)));
		CHECK(!s.step().has_value());
		CHECK(s.tasks[1].state == State::Blocked);

		s.unblock(1);
		CHECK(s.tasks[1].state == State::Ready);
		CHECK(s.step() == std::make_optional(std::make_pair(1u, 2ull)));
		CHECK(s.step() == std::make_optional(std::make_pair(1u, 2ull)));
	}
	std::cout << "blocked task is skipped: ok\n";

	// A syscall charges its entry and exit.
	{
		Costs costs{40, 30, 900};
		CHECK(costs.crossing() == 70);
		CHECK(costs.nonblocking(10) == 700);
		CHECK(costs.blocking(1) == 970);
	}
	std::cout << "syscall cost: ok\n";

	// A loop with calls reports the slowdown.
	{
		Costs costs{40, 30, 900};
		std::uint64_t iterations = 1000;
		std::uint64_t work = 10;

		CHECK(user_only(iterations, work) == 10000);
		CHECK(with_calls(iterations, work, 100, 0, costs) == 17000);
		CHECK(std::abs(slowdown(iterations, work, 100, 0, costs) - 1.7) < 1e-9);
		CHECK(with_calls(iterations, work, 100, 1, costs) == 17000 - 70 + 970);
	}
	std::cout << "loop slowdown: ok\n";

	std::cout << "all operating system checks passed\n";
	return 0;
}
