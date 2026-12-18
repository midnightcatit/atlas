// Lab 28: a CSMA/CA backoff simulator, in C++.
//
// WiFi avoids collisions instead of detecting them, by having every station wait a
// random number of idle slots before it transmits. This lab runs that contention:
// stations pick a backoff in a window, the smallest slot wins, and if two or more
// pick it they collide and everyone doubles the window. The result is a collision
// rate you can watch rise with the number of stations.

#include <algorithm>
#include <cassert>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <random>
#include <vector>

static int failures = 0;
#define CHECK(cond)                                                          \
	do {                                                                     \
		if (!(cond)) {                                                       \
			std::cerr << "FAIL " << __FILE__ << ":" << __LINE__ << ": "       \
			          << #cond << "\n";                                      \
			++failures;                                                      \
		}                                                                    \
	} while (0)

// A seeded generator, so a run is reproducible on every machine.
class Rng {
public:
	explicit Rng(std::uint32_t seed) : gen_(seed) {}

	int randrange(int n) {
		std::uniform_int_distribution<int> d(0, n - 1);
		return d(gen_);
	}

private:
	std::mt19937 gen_;
};

struct Round {
	std::vector<int> slots;
	int collisions = 0;
};

struct Stats {
	int rounds = 0;
	int collisions = 0;

	double collision_rate() const {
		return rounds != 0 ? static_cast<double>(collisions) / rounds : 0.0;
	}
};

static bool operator==(const Stats& a, const Stats& b) {
	return a.rounds == b.rounds && a.collisions == b.collisions;
}

// One round: the smallest backoff wins unless more than one station picked it.
static Round contend(int stations, int window, Rng& rng) {
	assert(stations >= 1 && "at least one station");
	assert(window >= 1 && "the window must have at least one slot");
	std::vector<int> slots;
	slots.reserve(static_cast<std::size_t>(stations));
	for (int i = 0; i < stations; ++i) {
		slots.push_back(rng.randrange(window));
	}
	const int smallest = *std::min_element(slots.begin(), slots.end());
	int count = 0;
	for (int s : slots) {
		if (s == smallest) {
			++count;
		}
	}
	return Round{slots, count > 1 ? count : 0};
}

// Simulate frames, doubling the window on a collision and resetting on a win.
static Stats simulate(int stations, int base_window, int max_window, int frames, int seed) {
	Rng rng(static_cast<std::uint32_t>(seed));
	int rounds = 0;
	int collisions = 0;
	for (int f = 0; f < frames; ++f) {
		int window = base_window;
		while (true) {
			++rounds;
			const Round r = contend(stations, window, rng);
			if (r.collisions > 0) {
				++collisions;
				window = std::min(window * 2, max_window);
			} else {
				break;
			}
		}
	}
	return Stats{rounds, collisions};
}

int main() {
	std::cout << "lab 28: CSMA/CA contention and its cost\n";

	std::cout << "\ncollision rate by station count (base window 16, 1000 frames)\n";
	for (int stations : {1, 2, 4, 8, 12, 16, 20, 32}) {
		const Stats s = simulate(stations, 16, 1024, 1000, 1234);
		std::cout << std::setw(3) << stations << " stations  " << std::fixed
		          << std::setprecision(1) << std::setw(5) << s.collision_rate() * 100.0
		          << "% collided  (" << (s.rounds - 1000) << " extra rounds for 1000 frames)\n";
	}

	std::cout << "\ncollision rate by base window (16 stations, 1000 frames)\n";
	for (int window : {8, 16, 32, 64, 128}) {
		const Stats s = simulate(16, window, 4096, 1000, 99);
		std::cout << "  window " << std::setw(4) << window << "  " << std::fixed
		          << std::setprecision(1) << std::setw(5) << s.collision_rate() * 100.0
		          << "% collided\n";
	}

	// a single station never collides.
	{
		const Stats s = simulate(1, 16, 1024, 200, 42);
		CHECK(s.collisions == 0);
		CHECK(s.collision_rate() == 0.0);
		std::cout << "\n  one station -> no collisions\n";
	}

	// the same seed gives the same run.
	{
		CHECK(simulate(8, 16, 1024, 500, 7) == simulate(8, 16, 1024, 500, 7));
		std::cout << "  same seed -> same run\n";
	}

	// every chosen slot is inside the window.
	{
		Rng rng(1);
		const Round r = contend(50, 32, rng);
		bool in_window = r.slots.size() == 50;
		for (int s : r.slots) {
			in_window = in_window && s < 32;
		}
		CHECK(in_window);
		std::cout << "  slots -> all inside the window\n";
	}

	// a shared smallest slot is a collision.
	{
		Rng rng(3);
		const Round r = contend(20, 16, rng);
		CHECK(r.collisions >= 2);
		std::cout << "  shared smallest slot -> collision\n";
	}

	// more stations collide more often.
	{
		const double quiet = simulate(2, 16, 1024, 1000, 11).collision_rate();
		const double busy = simulate(12, 16, 1024, 1000, 11).collision_rate();
		CHECK(busy > quiet);
		CHECK(busy > 0.15);
		std::cout << std::fixed << std::setprecision(3) << "  contention -> 2 stations " << quiet
		          << ", 12 stations " << busy << "\n";
	}

	// a wider window lowers the collision rate.
	{
		const double narrow = simulate(16, 8, 1024, 1000, 5).collision_rate();
		const double wide = simulate(16, 128, 1024, 1000, 5).collision_rate();
		CHECK(wide < narrow);
		std::cout << std::fixed << std::setprecision(3) << "  window -> 8 slots " << narrow
		          << ", 128 slots " << wide << "\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
