// Lab 16: a monotonic clock and a percentile calculation over a latency sample.
//
// Two pieces. A timer that reads elapsed time from a monotonic source, so a
// duration is always real and never negative. And a set of functions that describe
// a sample of durations: a percentile by the nearest-rank method, a fixed-width
// histogram, and a summary that puts the mean next to the tail.
//
// std::chrono::steady_clock is the standard library's monotonic clock, the C++
// twin of Rust's std::time::Instant. It is not the wall clock, so it cannot jump
// backwards when the system time is adjusted.

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <iostream>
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

// A monotonic timer. steady_clock never goes backwards, so the gap between two
// readings is a real elapsed duration.
class Timer {
public:
	Timer() : start_(std::chrono::steady_clock::now()) {}

	// Nanoseconds elapsed since the timer started.
	std::uint64_t elapsed_ns() const {
		auto d = std::chrono::steady_clock::now() - start_;
		return static_cast<std::uint64_t>(
		    std::chrono::duration_cast<std::chrono::nanoseconds>(d).count());
	}

private:
	std::chrono::steady_clock::time_point start_;
};

// A fixed reference point for the process, so now_ns returns a monotonic
// timestamp rather than an elapsed-since-this-call value. The function-local static
// is initialized exactly once, the C++ answer to Rust's OnceLock.
static std::chrono::steady_clock::time_point epoch() {
	static const auto start = std::chrono::steady_clock::now();
	return start;
}

// A monotonic clock read, in nanoseconds since the process first called it, for
// timing real work. This is the value the timer brackets, and it is the reading
// whose cost the harness must account for. The epoch is read into a local first, so
// its one-time initialization cannot be evaluated after the current reading, which
// would make the very first call look negative.
std::uint64_t now_ns() {
	const auto start = epoch();
	auto d = std::chrono::steady_clock::now() - start;
	return static_cast<std::uint64_t>(
	    std::chrono::duration_cast<std::chrono::nanoseconds>(d).count());
}

// The nearest-rank lookup on an already sorted slice, kept separate so the sort
// cost is paid once when several percentiles are read. Rank is ceil(p/100 * n),
// clamped to the sample [1, n].
static std::uint64_t nearest_rank(const std::vector<std::uint64_t>& sorted, double p) {
	const double n = static_cast<double>(sorted.size());
	auto rank = static_cast<long long>(std::ceil(p / 100.0 * n));
	if (rank < 1) {
		rank = 1;
	}
	if (rank > static_cast<long long>(sorted.size())) {
		rank = static_cast<long long>(sorted.size());
	}
	return sorted[static_cast<std::size_t>(rank - 1)];
}

// The percentile of a sample, in nanoseconds, by the nearest-rank method. A p of 0
// gives the smallest sample and a p of 100 gives the largest. The sample is not
// modified.
std::uint64_t percentile(const std::vector<std::uint64_t>& sample, double p) {
	std::vector<std::uint64_t> sorted = sample;
	std::sort(sorted.begin(), sorted.end());
	return nearest_rank(sorted, p);
}

// A fixed-width histogram of a sample. Bin i counts the samples in
// [i * width, (i + 1) * width). Returns the counts, one per bin, long enough to
// hold the largest sample.
std::vector<std::uint64_t> histogram(const std::vector<std::uint64_t>& sample,
                                     std::uint64_t width) {
	std::uint64_t max = 0;
	for (auto v : sample) {
		max = std::max(max, v);
	}
	const std::size_t bins = static_cast<std::size_t>(max / width) + 1;
	std::vector<std::uint64_t> counts(bins, 0);
	for (auto v : sample) {
		++counts[static_cast<std::size_t>(v / width)];
	}
	return counts;
}

// A one-line description of a latency sample.
struct Summary {
	std::size_t count = 0;
	double mean = 0.0;
	std::uint64_t p50 = 0;
	std::uint64_t p90 = 0;
	std::uint64_t p99 = 0;
	std::uint64_t p999 = 0;
	std::uint64_t max = 0;
};

// Gather the summary statistics for a sample, sorting once.
Summary summarize(const std::vector<std::uint64_t>& sample) {
	std::vector<std::uint64_t> sorted = sample;
	std::sort(sorted.begin(), sorted.end());
	std::uint64_t sum = 0;
	for (auto v : sorted) {
		sum += v;
	}
	Summary s;
	s.count = sorted.size();
	s.mean = static_cast<double>(sum) / static_cast<double>(sorted.size());
	s.p50 = nearest_rank(sorted, 50.0);
	s.p90 = nearest_rank(sorted, 90.0);
	s.p99 = nearest_rank(sorted, 99.0);
	s.p999 = nearest_rank(sorted, 99.9);
	s.max = sorted.back();
	return s;
}

int main() {
	std::cout << "lab 16: a monotonic clock and honest percentiles\n";

	// percentile uses nearest rank on a known sample.
	{
		// n = 10, so p50 is rank 5, p90 is rank 9, p99 is rank 10.
		std::vector<std::uint64_t> sample{1, 2, 3, 4, 5, 6, 7, 8, 9, 10};
		CHECK(percentile(sample, 0.0) == 1);
		CHECK(percentile(sample, 50.0) == 5);
		CHECK(percentile(sample, 90.0) == 9);
		CHECK(percentile(sample, 99.0) == 10);
		CHECK(percentile(sample, 100.0) == 10);
		std::cout << "  percentiles -> p50 5, p90 9, p99 10\n";
	}

	// percentile never decreases as p increases.
	{
		std::vector<std::uint64_t> sample;
		for (std::uint64_t i = 1; i <= 1000; ++i) {
			sample.push_back(i * i);
		}
		std::uint64_t last = 0;
		bool ok = true;
		for (double p : {0.0, 10.0, 25.0, 50.0, 75.0, 90.0, 99.0, 99.9, 100.0}) {
			const auto v = percentile(sample, p);
			ok = ok && v >= last;
			last = v;
		}
		CHECK(ok);
		std::cout << "  monotone -> never drops as p rises\n";
	}

	// percentile of a single sample is that sample.
	{
		std::vector<std::uint64_t> one{42};
		CHECK(percentile(one, 0.0) == 42);
		CHECK(percentile(one, 50.0) == 42);
		CHECK(percentile(one, 100.0) == 42);
		std::cout << "  single sample -> 42\n";
	}

	// histogram counts sum to the sample size.
	{
		std::vector<std::uint64_t> sample;
		for (std::uint64_t i = 0; i < 100; ++i) {
			sample.push_back(i);
		}
		auto counts = histogram(sample, 10);
		std::uint64_t total = 0;
		bool even = true;
		for (auto c : counts) {
			total += c;
			even = even && c == 10;
		}
		CHECK(total == 100);
		CHECK(even);
		std::cout << "  histogram -> 10 bins of 10\n";
	}

	// summary separates the mean from the tail.
	{
		// Ninety-nine fast samples and one very slow one: the mean stays low, but
		// the maximum and the top percentile expose the tail.
		std::vector<std::uint64_t> sample(999, 100);
		sample.push_back(100'000);
		auto s = summarize(sample);
		CHECK(s.count == 1000);
		CHECK(s.mean < 300.0);
		CHECK(s.p999 == 100'000);
		CHECK(s.max == 100'000);
		std::cout << "  summary -> mean " << s.mean << ", p999 " << s.p999 << "\n";
	}

	// the timer never goes backwards.
	{
		Timer t;
		const auto first = t.elapsed_ns();
		const auto second = t.elapsed_ns();
		CHECK(second >= first);
		// Two bare reads of the monotonic clock must also be non-decreasing.
		const auto a = now_ns();
		const auto b = now_ns();
		CHECK(b >= a);
		std::cout << "  monotonic clock -> never backwards\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
