// Lab 06: a set-associative cache simulator with LRU replacement, in C++.
//
// A cache is a number of sets; each set holds a fixed number of lines. An address
// is cut into a tag, an index, and an offset. The index picks the set, the tag is
// compared against the lines already in that set, and a full set evicts its least
// recently used line. Run an address trace through it and count the hits.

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

// One line in a cache: a tag and the tick it was last used on, for LRU.
struct Line {
	bool valid = false;
	std::uint64_t tag = 0;
	std::uint64_t last_used = 0;
};

// What happened on a single access, for tracing and tests.
struct Access {
	bool hit;
	std::size_t set;
	std::uint64_t tag;
};

// A set-associative cache with LRU replacement.
class Cache {
  public:
	// Build a cache from its total size in bytes, its associativity, and its
	// line size. The number of sets falls out of the three.
	Cache(std::size_t size_bytes, std::size_t ways, std::size_t line_bytes)
	    : ways_(ways), line_bytes_(line_bytes) {
		CHECK(ways >= 1);
		CHECK(line_bytes >= 1);
		std::size_t total_lines = size_bytes / line_bytes;
		CHECK(total_lines >= ways);
		std::size_t num_sets = total_lines / ways;
		sets_.assign(num_sets, std::vector<Line>(ways));
	}

	std::size_t num_sets() const { return sets_.size(); }
	std::size_t ways() const { return ways_; }
	std::uint64_t hits() const { return hits_; }
	std::uint64_t misses() const { return misses_; }
	std::uint64_t accesses() const { return hits_ + misses_; }

	// The hit rate over every access so far, or 0.0 before the first access.
	double hit_rate() const {
		std::uint64_t total = accesses();
		return total == 0 ? 0.0 : static_cast<double>(hits_) / static_cast<double>(total);
	}

	// Read one byte address, update the cache, and return the outcome.
	Access access(std::uint64_t addr) {
		++tick_;
		std::uint64_t block = addr / line_bytes_;
		std::uint64_t num_sets = sets_.size();
		std::size_t set = static_cast<std::size_t>(block % num_sets);
		std::uint64_t tag = block / num_sets;

		std::vector<Line>& slots = sets_[set];

		for (Line& l : slots) {
			if (l.valid && l.tag == tag) {
				l.last_used = tick_;
				++hits_;
				return {true, set, tag};
			}
		}

		Line* slot = nullptr;
		for (Line& l : slots) {
			if (!l.valid) {
				slot = &l;
				break;
			}
		}
		if (slot) {
			*slot = {true, tag, tick_};
		} else {
			// Every way is full, so the line untouched for the longest leaves.
			auto victim = std::min_element(slots.begin(), slots.end(),
			                               [](const Line& a, const Line& b) {
				                               return a.last_used < b.last_used;
			                               });
			*victim = {true, tag, tick_};
		}

		++misses_;
		return {false, set, tag};
	}

	// Run a whole trace and return the outcome of each access in order.
	std::vector<Access> run(const std::vector<std::uint64_t>& trace) {
		std::vector<Access> out;
		out.reserve(trace.size());
		for (std::uint64_t addr : trace) out.push_back(access(addr));
		return out;
	}

	// Clear every line and reset the counters.
	void reset() {
		for (std::vector<Line>& set : sets_) {
			for (Line& l : set) l = Line{};
		}
		tick_ = 0;
		hits_ = 0;
		misses_ = 0;
	}

  private:
	std::size_t ways_;
	std::size_t line_bytes_;
	std::vector<std::vector<Line>> sets_;
	std::uint64_t tick_ = 0;
	std::uint64_t hits_ = 0;
	std::uint64_t misses_ = 0;
};

// Address traces to run through the cache.
namespace traces {

// Read forward through `lines` lines, visiting each line `per_line` times.
std::vector<std::uint64_t> sequential(std::uint64_t lines, std::uint64_t line_bytes,
                                      std::uint64_t per_line) {
	std::vector<std::uint64_t> out;
	for (std::uint64_t i = 0; i < lines * per_line; ++i) {
		out.push_back((i / per_line) * line_bytes + (i % per_line) * 4);
	}
	return out;
}

// Step by a fixed stride, `count` times.
std::vector<std::uint64_t> strided(std::uint64_t count, std::uint64_t stride) {
	std::vector<std::uint64_t> out;
	for (std::uint64_t i = 0; i < count; ++i) out.push_back(i * stride);
	return out;
}

// Loop over a region of `region` lines, `repeats` times.
std::vector<std::uint64_t> looping(std::uint64_t region, std::uint64_t line_bytes,
                                   std::uint64_t repeats) {
	std::vector<std::uint64_t> out;
	for (std::uint64_t r = 0; r < repeats; ++r) {
		for (std::uint64_t i = 0; i < region; ++i) out.push_back(i * line_bytes);
	}
	return out;
}

// Two addresses that share a set but differ in tag, alternating `count` times.
std::vector<std::uint64_t> thrash(std::uint64_t sets, std::uint64_t line_bytes,
                                  std::uint64_t count) {
	std::vector<std::uint64_t> out;
	for (std::uint64_t i = 0; i < count; ++i) out.push_back((i % 2) * sets * line_bytes);
	return out;
}

}  // namespace traces

}  // namespace

int main() {
	// A direct-mapped cache conflicts; a wider one absorbs.
	{
		std::vector<std::uint64_t> trace;
		for (int i = 0; i < 6; ++i) trace.push_back(static_cast<std::uint64_t>(i % 2) * 32);

		Cache direct(16, 1, 16);
		direct.run(trace);
		CHECK(direct.hits() == 0);
		CHECK(direct.misses() == 6);

		Cache two_way(32, 2, 16);
		two_way.run(trace);
		CHECK(two_way.hits() == 4);
		CHECK(two_way.misses() == 2);
	}
	std::cout << "conflict and associativity: ok\n";

	// The remaining trace helpers produce the addresses they document.
	{
		CHECK(traces::strided(4, 8) == (std::vector<std::uint64_t>{0, 8, 16, 24}));
		CHECK(traces::thrash(2, 16, 4) == (std::vector<std::uint64_t>{0, 32, 0, 32}));
	}
	std::cout << "trace helpers: ok\n";

	// A sequential trace hits on the second read of a line.
	{
		std::vector<std::uint64_t> trace = traces::sequential(4, 16, 2);
		CHECK(trace == (std::vector<std::uint64_t>{0, 4, 16, 20, 32, 36, 48, 52}));

		Cache cache(64, 1, 16);
		cache.run(trace);
		CHECK(cache.hits() == 4);
		CHECK(cache.misses() == 4);
		CHECK(cache.num_sets() == 4);
	}
	std::cout << "sequential trace: ok\n";

	// LRU evicts the least recently used line.
	{
		Cache cache(32, 2, 16);
		std::vector<Access> out = cache.run({0, 16, 0, 32, 0});
		std::size_t hit_count = 0;
		for (const Access& a : out) {
			if (a.hit) ++hit_count;
		}
		CHECK(hit_count == 2);
		CHECK(cache.hits() == 2);
		CHECK(cache.misses() == 3);
		CHECK(out[4].hit);  // only holds if 16 was the one evicted
	}
	std::cout << "lru replacement: ok\n";

	// The hit rate is hits over accesses.
	{
		Cache cache(64, 1, 16);
		cache.run(traces::sequential(4, 16, 2));
		CHECK(cache.accesses() == 8);
		CHECK(cache.hit_rate() == 0.5);
	}
	std::cout << "hit rate: ok\n";

	// A loop fits once the cache holds the region.
	{
		std::vector<std::uint64_t> trace = traces::looping(4, 16, 6);

		Cache fits(64, 1, 16);
		fits.run(trace);
		CHECK(fits.misses() == 4);
		CHECK(fits.hits() == 20);

		Cache small(32, 1, 16);
		small.run(trace);
		CHECK(small.misses() == 24);
		CHECK(small.hits() == 0);
	}
	std::cout << "looping trace: ok\n";

	std::cout << "all cache checks passed\n";
	return 0;
}
