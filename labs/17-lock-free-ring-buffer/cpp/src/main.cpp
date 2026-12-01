// Lab 17: a single-producer single-consumer ring buffer.
//
// A fixed array of power-of-two slots and two free-running cursors. The producer
// writes a value into write & mask and then publishes write with release; the
// consumer loads write with acquire, reads the value, and publishes read with
// release. Each cursor is written by exactly one side, so no lock and no
// compare-and-swap are needed. The slots are std::atomic, which keeps the whole
// thing free of data races: there is no uninitialized or aliased memory to reason
// about.

#include <atomic>
#include <cassert>
#include <cstdint>
#include <iostream>
#include <optional>
#include <thread>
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

// A bounded single-producer single-consumer ring buffer of u64 values.
class SpscRing {
public:
	explicit SpscRing(std::size_t capacity)
	    : mask_(capacity - 1), slots_(capacity) {
		assert(is_power_of_two(capacity) && "capacity must be a power of two");
	}

	static bool is_power_of_two(std::size_t n) { return n > 0 && (n & (n - 1)) == 0; }

	std::size_t capacity() const { return mask_ + 1; }

	// How many values are currently in the ring.
	std::size_t len() const {
		const auto w = write_.load(std::memory_order_acquire);
		const auto r = read_.load(std::memory_order_acquire);
		return w - r;
	}

	bool is_empty() const { return len() == 0; }
	bool is_full() const { return len() == capacity(); }

	// Push a value. Returns false and changes nothing when the ring is full.
	bool push(std::uint64_t value) {
		const auto w = write_.load(std::memory_order_relaxed);
		const auto r = read_.load(std::memory_order_acquire);
		if (w - r >= capacity()) {
			return false;
		}
		slots_[w & mask_].store(value, std::memory_order_relaxed);
		// Release: the value store above must be visible before the cursor moves.
		write_.store(w + 1, std::memory_order_release);
		return true;
	}

	// Pop the oldest value, or nullopt when the ring is empty.
	std::optional<std::uint64_t> pop() {
		const auto r = read_.load(std::memory_order_relaxed);
		// Acquire: any value written before the matching release is now visible.
		const auto w = write_.load(std::memory_order_acquire);
		if (r == w) {
			return std::nullopt;
		}
		const auto value = slots_[r & mask_].load(std::memory_order_relaxed);
		read_.store(r + 1, std::memory_order_release);
		return value;
	}

private:
	std::size_t mask_;
	std::vector<std::atomic<std::uint64_t>> slots_;
	std::atomic<std::size_t> write_{0};
	std::atomic<std::size_t> read_{0};
};

int main() {
	std::cout << "lab 17: the single-producer single-consumer ring\n";

	// values come out in the order they went in.
	{
		SpscRing ring(8);
		for (std::uint64_t i = 1; i <= 5; ++i) {
			CHECK(ring.push(i));
		}
		bool ok = true;
		for (std::uint64_t i = 1; i <= 5; ++i) {
			auto v = ring.pop();
			ok = ok && v.has_value() && *v == i;
		}
		CHECK(ok);
		CHECK(!ring.pop().has_value());
		std::cout << "  in-order -> 1..5 out\n";
	}

	// a full ring refuses and an empty ring returns none.
	{
		SpscRing ring(4);
		CHECK(ring.push(10));
		CHECK(ring.push(11));
		CHECK(ring.push(12));
		CHECK(ring.push(13));
		CHECK(!ring.push(14)); // a full ring must refuse, not overwrite
		CHECK(ring.len() == 4);
		CHECK(ring.pop() == 10);
		CHECK(ring.push(14)); // room appeared, so push must succeed again
		std::cout << "  full -> refuses; after a pop -> accepts\n";
	}

	// wrapping many times preserves every value.
	{
		SpscRing ring(4);
		std::uint64_t next_out = 0;
		bool ok = true;
		// Push and pop in a pattern that wraps the four-slot ring dozens of times.
		for (std::uint64_t i = 0; i < 100; ++i) {
			ok = ok && ring.push(i);
			if (ring.len() == ring.capacity()) {
				auto v = ring.pop();
				ok = ok && v.has_value() && *v == next_out;
				++next_out;
			}
		}
		while (auto v = ring.pop()) {
			ok = ok && *v == next_out;
			++next_out;
		}
		CHECK(ok);
		CHECK(next_out == 100);
		std::cout << "  wrap -> 100 values preserved\n";
	}

	// the len tracks a hand-stepped sequence.
	{
		SpscRing ring(8);
		CHECK(ring.is_empty());
		CHECK(ring.len() == 0);
		ring.push(1);
		ring.push(2);
		ring.push(3);
		CHECK(ring.len() == 3);
		ring.pop();
		ring.pop();
		CHECK(ring.len() == 1);
		CHECK(!ring.is_empty());
		std::cout << "  len -> 3, then 1\n";
	}

	// a non-power-of-two capacity is rejected by the predicate.
	{
		CHECK(!SpscRing::is_power_of_two(3));
		CHECK(SpscRing::is_power_of_two(4));
		std::cout << "  capacity 3 -> rejected, 4 -> accepted\n";
	}

	// a producer and consumer thread never lose or reorder.
	{
		constexpr std::uint64_t n = 100'000;
		SpscRing ring(1024);

		std::thread producer([&ring] {
			std::uint64_t i = 0;
			while (i < n) {
				if (ring.push(i)) {
					++i;
				} else {
					std::this_thread::yield();
				}
			}
		});

		std::vector<std::uint64_t> got;
		got.reserve(static_cast<std::size_t>(n));
		while (got.size() < static_cast<std::size_t>(n)) {
			if (auto v = ring.pop()) {
				got.push_back(*v);
			} else {
				std::this_thread::yield();
			}
		}
		producer.join();

		bool ordered = got.size() == static_cast<std::size_t>(n);
		for (std::size_t i = 0; i < got.size() && ordered; ++i) {
			ordered = got[i] == static_cast<std::uint64_t>(i);
		}
		CHECK(ordered);
		std::cout << "  threads -> " << got.size() << " values, no loss or reorder\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
