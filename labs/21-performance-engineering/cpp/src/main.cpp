// Lab 15: a cache-effect and false-sharing benchmark harness.
//
// Two things the module claims are made into code here. The stride model counts
// the distinct cache lines a strided walk touches and divides by the number of
// accesses, so the cliff at the line size is a number a check can pin. The
// cache-line padding is real: a counter wrapped in alignas(64) is a full line
// wide, so two of them never share one, and the timer helper reports a median and
// a high percentile instead of a single run.

#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <memory>
#include <set>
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

// The cache line a modern core moves and tracks.
constexpr std::size_t CACHE_LINE = 64;
// The element size assumed by the stride model, one u64. Kept to name the unit
// the stride is measured in, matching the Rust twin's public constant.
[[maybe_unused]] constexpr std::size_t ELEMENT_BYTES = 8;

// A value padded to a full cache line, so two of them never share one. alignas
// is the C++ way to force the alignment Rust spells as #[repr(align(64))].
struct alignas(64) PaddedAtomic {
	explicit PaddedAtomic(std::uint64_t value = 0) : value(value) {}
	std::atomic<std::uint64_t> value;
};

// The distinct cache lines a walk touches, stepping by `stride` through `length`
// elements, with `line_elems` elements per line.
std::size_t lines_touched(std::size_t stride, std::size_t length, std::size_t line_elems) {
	std::set<std::size_t> lines;
	for (std::size_t i = 0; i < length; i += stride) {
		lines.insert(i / line_elems);
	}
	return lines.size();
}

// How many accesses a walk makes, which is ceiling(length / stride).
std::size_t accesses(std::size_t stride, std::size_t length) {
	return (length + stride - 1) / stride;
}

// Cache lines touched per access. Small strides ride one line; a stride at or past
// the line size touches a fresh line every time, which is the cliff.
double lines_per_access(std::size_t stride, std::size_t length, std::size_t line_elems) {
	const auto a = accesses(stride, length);
	if (a == 0) {
		return 0.0;
	}
	return static_cast<double>(lines_touched(stride, length, line_elems)) /
	       static_cast<double>(a);
}

// Run the model over a set of strides, as a sweep harness would.
std::vector<std::pair<std::size_t, double>> stride_sweep(std::size_t length,
                                                         std::size_t line_elems,
                                                         const std::vector<std::size_t>& strides) {
	std::vector<std::pair<std::size_t, double>> out;
	for (auto s : strides) {
		out.emplace_back(s, lines_per_access(s, length, line_elems));
	}
	return out;
}

// A counter sharded one cache line per thread, summed only on read.
class ShardedCounter {
public:
	explicit ShardedCounter(std::size_t shards) : slots_(shards) {}

	void add(std::size_t shard, std::uint64_t value) {
		slots_[shard % slots_.size()].value.fetch_add(value, std::memory_order_relaxed);
	}

	std::uint64_t sum() const {
		std::uint64_t total = 0;
		for (const auto& s : slots_) {
			total += s.value.load(std::memory_order_relaxed);
		}
		return total;
	}

	// How many bytes a slot occupies. Padded to a full line, so it is CACHE_LINE.
	std::size_t slot_bytes() const { return sizeof(PaddedAtomic); }

private:
	std::vector<PaddedAtomic> slots_;
};

// Each thread owns one shard, so no two threads touch the same cache line.
void hammer_sharded(const std::shared_ptr<ShardedCounter>& counter, std::size_t threads,
                    std::uint64_t per_thread) {
	std::vector<std::thread> workers;
	workers.reserve(threads);
	for (std::size_t shard = 0; shard < threads; ++shard) {
		workers.emplace_back([counter, shard, per_thread] {
			counter->add(shard, per_thread);
		});
	}
	for (auto& t : workers) {
		t.join();
	}
}

// A median and a high percentile, the two numbers a latency report needs.
struct Stats {
	std::uint64_t median = 0;
	std::uint64_t p99 = 0;
};

// Sort the samples and report the median and the 99th percentile.
Stats summarize(std::vector<std::uint64_t> samples) {
	std::sort(samples.begin(), samples.end());
	const std::size_t n = samples.size();
	Stats s;
	s.median = samples[n / 2];
	// The 99th percentile: the smallest index whose rank covers 99 percent.
	std::size_t idx = ((n * 99) + 99) / 100; // ceiling(n * 99 / 100)
	idx = idx == 0 ? 0 : idx - 1;
	if (idx >= n) {
		idx = n - 1;
	}
	s.p99 = samples[idx];
	return s;
}

int main() {
	std::cout << "lab 15: the stride model, padding, and a tail-aware summary\n";

	// a sequential walk rides the line for free.
	{
		CHECK(lines_touched(1, 32, 8) == 4);
		CHECK(std::fabs(lines_per_access(1, 32, 8) - 0.125) < 1e-12);
		std::cout << "  stride 1 -> 4 lines, 0.125 lines/access\n";
	}

	// a stride at the line size touches a fresh line every time.
	{
		CHECK(std::fabs(lines_per_access(8, 32, 8) - 1.0) < 1e-12);
		CHECK(std::fabs(lines_per_access(16, 32, 8) - 1.0) < 1e-12);
		CHECK(std::fabs(lines_per_access(32, 32, 8) - 1.0) < 1e-12);
		std::cout << "  stride 8,16,32 -> 1.0 lines/access\n";
	}

	// the sweep reports a pair per stride.
	{
		auto sweep = stride_sweep(64, 8, {1, 8, 64});
		CHECK(sweep.size() == 3);
		CHECK(sweep[0].first == 1);
		CHECK(sweep[0].second < sweep[1].second);
		std::cout << "  sweep -> 3 pairs, rising\n";
	}

	// a padded counter is a full cache line.
	{
		CHECK(sizeof(PaddedAtomic) == CACHE_LINE);
		std::cout << "  sizeof(PaddedAtomic) -> " << sizeof(PaddedAtomic) << "\n";
	}

	// sharded counters sum to the exact total.
	{
		auto counter = std::make_shared<ShardedCounter>(4);
		hammer_sharded(counter, 4, 25'000);
		CHECK(counter->sum() == 100'000);
		CHECK(counter->slot_bytes() == CACHE_LINE);
		std::cout << "  sharded -> sum " << counter->sum() << "\n";
	}

	// summarize reports the median and the tail.
	{
		// Sorted, this is [1, 2, 3, 4, 5, 100]. The median index is 3, which is 4,
		// and the top of the distribution is 100. The average would be about 19,
		// which hides both ends.
		auto stats = summarize({5, 1, 4, 2, 3, 100});
		CHECK(stats.median == 4);
		CHECK(stats.p99 == 100);
		std::cout << "  summarize -> median " << stats.median << ", p99 " << stats.p99 << "\n";
	}

	// summarize on a sorted odd sample.
	{
		auto stats = summarize({1, 2, 3, 4, 100});
		CHECK(stats.median == 3);
		CHECK(stats.p99 == 100);
		std::cout << "  odd sample -> median 3, p99 100\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
