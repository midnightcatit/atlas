// Lab 08: storage and I/O, the cost of crossing from CPU to device, in C++.
//
// Three pieces, bottom up:
// 1. a latency model that adds a per-stage cost, so a device crossing is seen to
//    dominate the total;
// 2. a disk-scheduling simulator (FCFS, SSTF, SCAN) that reports total head
//    movement over a request queue;
// 3. a DMA versus programmed-I/O comparison that counts CPU operations, so the
//    per-byte cost of a copy is visible.
//
// The latency figures are illustrative, of the order you find in the usual
// latency table. They are a model, not a datasheet.

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <functional>
#include <iostream>
#include <string_view>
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

// Illustrative latencies in nanoseconds.
constexpr std::uint64_t L1_NS = 1;
constexpr std::uint64_t DRAM_NS = 100;
constexpr std::uint64_t SSD_NS = 100000;
constexpr std::uint64_t DC_ROUND_TRIP_NS = 500000;
constexpr std::uint64_t HDD_NS = 10000000;
constexpr std::uint64_t WAN_ROUND_TRIP_NS = 150000000;

// One stage of an I/O path, with an illustrative cost in nanoseconds.
struct Stage {
	const char* name;
	std::uint64_t ns;
};

// The read path: the software stages above the device, then the device itself.
// The costs are illustrative of a read that misses the page cache, so the device
// step is real and dominates.
std::vector<Stage> read_path() {
	return {
		{"application", 0},
		{"syscall", 300},
		{"VFS", 1000},
		{"block layer", 1000},
		{"driver", 1000},
		{"device (SSD)", SSD_NS},
	};
}

// Sum the per-stage cost of a path.
std::uint64_t total_ns(const std::vector<Stage>& stages) {
	std::uint64_t total = 0;
	for (const Stage& s : stages) total += s.ns;
	return total;
}

// The share of the total spent in the named stage, in the range 0.0 to 1.0.
double stage_share(const std::vector<Stage>& stages, const char* name) {
	std::uint64_t total = total_ns(stages);
	if (total == 0) return 0.0;
	std::uint64_t part = 0;
	for (const Stage& s : stages) {
		if (std::string_view(s.name) == name) part += s.ns;
	}
	return static_cast<double>(part) / static_cast<double>(total);
}

// Absolute distance between two cylinders.
std::uint64_t movement(std::uint32_t from, std::uint32_t to) {
	return from >= to ? from - to : to - from;
}

// First come, first served: serve the requests in arrival order.
std::uint64_t fcfs(const std::vector<std::uint32_t>& queue, std::uint32_t start) {
	std::uint32_t cur = start;
	std::uint64_t total = 0;
	for (std::uint32_t r : queue) {
		total += movement(cur, r);
		cur = r;
	}
	return total;
}

// Shortest seek time first: always serve the nearest pending request. Greedy,
// and it can starve a request far from the head.
std::uint64_t sstf(const std::vector<std::uint32_t>& queue, std::uint32_t start) {
	std::vector<std::uint32_t> pending = queue;
	std::uint32_t cur = start;
	std::uint64_t total = 0;
	while (!pending.empty()) {
		std::size_t best = 0;
		for (std::size_t i = 1; i < pending.size(); ++i) {
			if (movement(cur, pending[i]) < movement(cur, pending[best])) best = i;
		}
		std::uint32_t r = pending[best];
		pending.erase(pending.begin() + static_cast<std::ptrdiff_t>(best));
		total += movement(cur, r);
		cur = r;
	}
	return total;
}

// SCAN, the elevator. Sweep in the chosen direction serving requests, reach the
// end of the disk, then reverse and serve the rest. max_cyl is the highest
// cylinder, and dir_up is the initial direction.
std::uint64_t scan(const std::vector<std::uint32_t>& queue, std::uint32_t start,
                   std::uint32_t max_cyl, bool dir_up) {
	std::vector<std::uint32_t> up, down;
	for (std::uint32_t r : queue) {
		if (r >= start) {
			up.push_back(r);
		} else {
			down.push_back(r);
		}
	}
	std::sort(up.begin(), up.end());
	std::sort(down.begin(), down.end(), std::greater<std::uint32_t>());
	std::uint32_t cur = start;
	std::uint64_t total = 0;
	if (dir_up) {
		for (std::uint32_t r : up) {
			total += movement(cur, r);
			cur = r;
		}
		total += movement(cur, max_cyl);
		cur = max_cyl;
		for (std::uint32_t r : down) {
			total += movement(cur, r);
			cur = r;
		}
	} else {
		for (std::uint32_t r : down) {
			total += movement(cur, r);
			cur = r;
		}
		total += movement(cur, 0);
		cur = 0;
		for (std::uint32_t r : up) {
			total += movement(cur, r);
			cur = r;
		}
	}
	return total;
}

// Programmed I/O: the CPU copies each word by hand, a read and a write per word.
// The cost grows with the transfer size.
std::uint64_t programmed_io_cpu_ops(std::uint64_t bytes, std::uint64_t word) {
	std::uint64_t words = (bytes + word - 1) / word;
	return words * 2;
}

// DMA: the CPU programs one small descriptor, then the engine moves the bytes.
// The CPU cost is fixed, whatever the transfer size.
constexpr std::uint64_t DMA_SETUP_OPS = 8;

// Whether DMA does less CPU work than programmed I/O for this transfer. True
// once the transfer is larger than a few words, where the setup pays off.
bool dma_is_cheaper(std::uint64_t bytes, std::uint64_t word) {
	return DMA_SETUP_OPS < programmed_io_cpu_ops(bytes, word);
}

}  // namespace

int main() {
	// The illustrative latencies are ordered as the module claims.
	CHECK(L1_NS < DRAM_NS && DRAM_NS < SSD_NS && SSD_NS < DC_ROUND_TRIP_NS &&
	      DC_ROUND_TRIP_NS < HDD_NS && HDD_NS < WAN_ROUND_TRIP_NS);

	// A device crossing dominates the total.
	{
		std::vector<Stage> path = read_path();
		CHECK(stage_share(path, "device (SSD)") > 0.9);
		CHECK(total_ns(path) == SSD_NS + 300 + 1000 + 1000 + 1000);
	}
	std::cout << "latency path: ok\n";

	// A known queue costs a known total under each policy.
	{
		std::vector<std::uint32_t> q = {98, 183, 37, 122, 14, 124, 65, 67};
		CHECK(fcfs(q, 53) == 640);
		CHECK(sstf(q, 53) == 236);
		CHECK(scan(q, 53, 199, true) == 331);
	}
	std::cout << "disk scheduling: ok\n";

	// SCAN serves downward when it starts downward.
	{
		std::vector<std::uint32_t> q = {98, 183, 37, 122, 14, 124, 65, 67};
		std::uint64_t expected = (53 - 37) + (37 - 14) + (14 - 0) + 65 + (67 - 65) + (98 - 67) +
		                         (122 - 98) + (124 - 122) + (183 - 124);
		CHECK(scan(q, 53, 199, false) == expected);
	}
	std::cout << "scan downward: ok\n";

	// DMA beats programmed I/O for a real transfer.
	{
		std::uint64_t mib = std::uint64_t{1} << 20;
		CHECK(programmed_io_cpu_ops(mib, 8) == 262144);
		CHECK(dma_is_cheaper(mib, 8));
		CHECK(!dma_is_cheaper(8, 8));  // a single word is not worth the setup
	}
	std::cout << "dma versus programmed io: ok\n";

	std::cout << "all storage and io checks passed\n";
	return 0;
}
