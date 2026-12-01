// Lab 10: a memory-ordering model and a lock-free counter, in C++.
//
// The store buffer is a small deterministic model of the picture in the module: a
// writer fills its own buffer and then publishes a flag, and a reader can see the
// flag before the payload unless a release drains the buffer first. The counter is
// real: several threads hammer an atomic, and the check asserts the total is
// exact, which a lost update would break.

#include <atomic>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <memory>
#include <thread>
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

// A writer's store buffer, small enough to reason about.
//
// produce stages a payload write and then a flag write. reader_sees returns what
// another thread could observe: the flag, always, and the payload only if the
// buffer was drained first. Drain happens on a release store (writer side) or an
// acquire load (reader side); that is the pairing the memory model defines.
struct StoreBuffer {
	std::uint64_t payload = 0;
	std::uint64_t flag = 0;
	bool drained = false;

	// Stage the two writes, as x = 1; flag = 1; would.
	void produce() {
		payload = 1;
		flag = 1;
		drained = false;
	}

	// A release store: the writer drains its buffer before publishing.
	void release() { drained = true; }

	// An acquire load: observing the flag also pulls in the payload.
	void acquire() { drained = true; }

	// What a second thread can see: the flag, and the payload only if drained.
	std::pair<std::uint64_t, std::uint64_t> reader_sees() const {
		return {drained ? payload : 0, flag};
	}
};

// A counter whose increment is a single atomic step, so nothing is lost.
class Counter {
  public:
	// One indivisible increment. Relaxed is enough for a counter nobody reads
	// until the threads have joined.
	void increment() { value_.fetch_add(1, std::memory_order_relaxed); }
	std::size_t get() const { return value_.load(std::memory_order_relaxed); }

  private:
	std::atomic<std::size_t> value_{0};
};

// Increment a shared counter from `threads` threads, `per_thread` times each.
void hammer(const std::shared_ptr<Counter>& counter, std::size_t threads,
            std::size_t per_thread) {
	std::vector<std::thread> handles;
	handles.reserve(threads);
	for (std::size_t t = 0; t < threads; ++t) {
		handles.emplace_back([counter, per_thread] {
			for (std::size_t i = 0; i < per_thread; ++i) counter->increment();
		});
	}
	for (std::thread& h : handles) h.join();
}

// A counter sharded one slot per thread, summed only on read. This is the trick
// that keeps threads off each other's cache lines.
class ShardedCounter {
  public:
	explicit ShardedCounter(std::size_t shards) {
		CHECK(shards >= 1);
		slots_ = std::make_unique<std::atomic<std::size_t>[]>(shards);
		for (std::size_t i = 0; i < shards; ++i) slots_[i].store(0);
		count_ = shards;
	}

	void add(std::size_t shard, std::size_t value) {
		slots_[shard % count_].fetch_add(value, std::memory_order_relaxed);
	}

	std::size_t sum() const {
		std::size_t total = 0;
		for (std::size_t i = 0; i < count_; ++i) total += slots_[i].load(std::memory_order_relaxed);
		return total;
	}

  private:
	std::unique_ptr<std::atomic<std::size_t>[]> slots_;
	std::size_t count_;
};

// Each thread owns one shard, so no two threads touch the same counter.
void hammer_sharded(const std::shared_ptr<ShardedCounter>& counter, std::size_t threads,
                    std::size_t per_thread) {
	std::vector<std::thread> handles;
	handles.reserve(threads);
	for (std::size_t shard = 0; shard < threads; ++shard) {
		handles.emplace_back([counter, shard, per_thread] {
			counter->add(shard, per_thread);
		});
	}
	for (std::thread& h : handles) h.join();
}

}  // namespace

int main() {
	// An unordered publish lets a reader see the flag before the payload.
	{
		StoreBuffer buf;
		buf.produce();
		CHECK(buf.reader_sees() == std::make_pair(std::uint64_t{0}, std::uint64_t{1}));
	}
	std::cout << "unordered publish: ok\n";

	// A release then acquire orders the payload before the flag.
	{
		StoreBuffer buf;
		buf.produce();
		buf.release();
		CHECK(buf.reader_sees() == std::make_pair(std::uint64_t{1}, std::uint64_t{1}));

		StoreBuffer buf2;
		buf2.produce();
		buf2.acquire();
		CHECK(buf2.reader_sees() == std::make_pair(std::uint64_t{1}, std::uint64_t{1}));
	}
	std::cout << "release then acquire: ok\n";

	// An atomic counter loses no increments.
	{
		auto counter = std::make_shared<Counter>();
		hammer(counter, 4, 25000);
		CHECK(counter->get() == 100000);
	}
	std::cout << "atomic counter: ok\n";

	// The sharded counter sums to the same total.
	{
		auto counter = std::make_shared<ShardedCounter>(4);
		hammer_sharded(counter, 4, 25000);
		CHECK(counter->sum() == 100000);
	}
	std::cout << "sharded counter: ok\n";

	// Shards can be summed as they are added.
	{
		ShardedCounter counter(3);
		counter.add(0, 5);
		counter.add(1, 7);
		counter.add(2, 11);
		counter.add(3, 1);  // a shard index wraps back onto shard 0
		CHECK(counter.sum() == 24);
	}
	std::cout << "shards sum: ok\n";

	std::cout << "all concurrency checks passed\n";
	return 0;
}
