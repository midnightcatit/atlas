// Lab 18: a fixed-block memory pool and a first-touch model.
//
// The pool pre-allocates one arena and carves it into equal blocks at startup,
// threading the unused blocks onto a free list. Allocating pops a block and
// freeing pushes one back, so the hot path never calls a general allocator and
// never grows, which is what keeps it off the page fault. The first-touch model
// records where a page lands and counts the accesses that cross to another node.

#include <algorithm>
#include <cstdint>
#include <iostream>
#include <optional>
#include <unordered_map>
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

// A pool of fixed-size blocks carved from one arena.
class MemoryPool {
public:
	MemoryPool(std::size_t block_size, std::size_t block_count)
	    : block_size_(block_size), block_count_(block_count), in_use_(block_count, false) {
		// The free list starts as every block, stacked so the first alloc is block 0.
		for (std::size_t i = block_count; i-- > 0;) {
			free_.push_back(i);
		}
	}

	std::size_t block_size() const { return block_size_; }
	std::size_t block_count() const { return block_count_; }

	// The byte address of a block, which is just its index times the block size.
	std::size_t block_address(std::size_t block) const { return block * block_size_; }

	std::size_t available() const { return free_.size(); }

	std::size_t in_use() const {
		std::size_t n = 0;
		for (bool b : in_use_) {
			if (b) {
				++n;
			}
		}
		return n;
	}

	// How many allocations this pool has served over its life.
	std::uint64_t allocations() const { return allocations_; }

	// Take a block, or nullopt when the pool is exhausted. Never grows, never faults.
	std::optional<std::size_t> alloc() {
		if (free_.empty()) {
			return std::nullopt;
		}
		const std::size_t block = free_.back();
		free_.pop_back();
		in_use_[block] = true;
		++allocations_;
		return block;
	}

	// Return a block to the pool. Returns false when the block was not checked out,
	// which is the double free the Rust twin panics on.
	bool free(std::size_t block) {
		if (block >= block_count_ || !in_use_[block]) {
			return false;
		}
		in_use_[block] = false;
		free_.push_back(block);
		return true;
	}

private:
	std::size_t block_size_;
	std::size_t block_count_;
	std::vector<std::size_t> free_;
	std::vector<bool> in_use_;
	std::uint64_t allocations_ = 0;
};

// The node that owns each page after first touch: the node of the first write.
std::unordered_map<std::size_t, std::size_t> first_touch(
    const std::vector<std::pair<std::size_t, std::size_t>>& touches) {
	std::unordered_map<std::size_t, std::size_t> home;
	for (const auto& [page, node] : touches) {
		home.emplace(page, node); // keeps the first touch, ignores the rest
	}
	return home;
}

// How many of the given accesses land on a node other than the page's owner.
std::size_t remote_accesses(
    const std::vector<std::pair<std::size_t, std::size_t>>& touches,
    const std::unordered_map<std::size_t, std::size_t>& home) {
	std::size_t n = 0;
	for (const auto& [page, node] : touches) {
		auto it = home.find(page);
		if (it != home.end() && it->second != node) {
			++n;
		}
	}
	return n;
}

int main() {
	std::cout << "lab 18: the fixed-block pool and first-touch placement\n";

	// alloc hands out every block then stops.
	{
		MemoryPool pool(64, 4);
		auto a = pool.alloc();
		auto b = pool.alloc();
		auto c = pool.alloc();
		auto d = pool.alloc();
		CHECK(a && b && c && d);
		CHECK(pool.available() == 0);
		CHECK(pool.in_use() == 4);
		std::vector<std::size_t> seen{*a, *b, *c, *d};
		std::sort(seen.begin(), seen.end());
		CHECK((seen == std::vector<std::size_t>{0, 1, 2, 3}));
		CHECK(!pool.alloc().has_value()); // an exhausted pool must refuse
		CHECK(pool.allocations() == 4);
		std::cout << "  alloc x4 -> blocks 0..3, then refuses\n";
	}

	// a freed block is reused before any new one.
	{
		MemoryPool pool(64, 3);
		auto a = pool.alloc();
		pool.alloc();
		pool.alloc();
		CHECK(!pool.alloc().has_value());
		pool.free(*a);
		CHECK(pool.available() == 1);
		// The next alloc must hand back the block just freed.
		CHECK(pool.alloc() == a);
		CHECK(pool.allocations() == 4);
		std::cout << "  free then alloc -> same block reused\n";
	}

	// block addresses are index times block size.
	{
		MemoryPool pool(128, 8);
		CHECK(pool.block_address(0) == 0);
		CHECK(pool.block_address(3) == 384);
		CHECK(pool.block_size() == 128);
		std::cout << "  address(3) -> 384\n";
	}

	// freeing a block twice is refused.
	{
		MemoryPool pool(64, 2);
		auto a = pool.alloc();
		CHECK(pool.free(*a));
		CHECK(!pool.free(*a)); // second free is not checked out
		std::cout << "  free twice -> second refused\n";
	}

	// split first touch is all local.
	{
		// Four pages, first two touched by node 0, last two by node 1.
		std::vector<std::pair<std::size_t, std::size_t>> setup = {{0, 0}, {1, 0}, {2, 1}, {3, 1}};
		auto home = first_touch(setup);
		// Later reads by the owning node: all local.
		std::vector<std::pair<std::size_t, std::size_t>> reads = {{0, 0}, {1, 0}, {2, 1}, {3, 1}};
		CHECK(remote_accesses(reads, home) == 0);
		std::cout << "  split touch -> 0 remote accesses\n";
	}

	// single first touch forces remote reads.
	{
		// Node 0 writes every page, then node 1 reads all four.
		std::vector<std::pair<std::size_t, std::size_t>> setup = {{0, 0}, {1, 0}, {2, 0}, {3, 0}};
		auto home = first_touch(setup);
		std::vector<std::pair<std::size_t, std::size_t>> reads = {{0, 1}, {1, 1}, {2, 1}, {3, 1}};
		CHECK(remote_accesses(reads, home) == 4);
		std::cout << "  single touch -> 4 remote accesses\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
