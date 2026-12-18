// Lab 07: virtual memory, a page table, a TLB, and the walk between them, in C++.
//
// A virtual address is split into a page number and an offset. The page number is
// translated through a two-level page table; the offset passes through. The TLB
// caches recent translations so most accesses skip the walk. The MMU here counts
// hits, walks, and faults, which is the whole story of the module in three
// numbers.

#include <algorithm>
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

// A page table entry: whether the page is present, and its frame if so.
struct Entry {
	bool present = false;
	std::uint64_t frame = 0;
};

// A two-level page table. The virtual page number is split into an L1 index and
// an L2 index, so a walk reads two levels. Only the second-level tables that are
// used are allocated, which is the point of a tree over one flat table.
class PageTable {
  public:
	PageTable(std::uint32_t offset_bits, std::uint32_t index_bits)
	    : offset_bits_(offset_bits), index_bits_(index_bits) {
		std::size_t len = std::size_t{1} << index_bits;
		l2_len_ = len;
		l1_.assign(len, false);
		l2_.assign(len * len, Entry{});
	}

	std::uint64_t page_size() const { return std::uint64_t{1} << offset_bits_; }

	// Map a virtual page number to a frame, allocating its second-level table.
	void map(std::uint64_t vpn, std::uint64_t frame) {
		auto [l1, l2] = split(vpn);
		l1_[l1] = true;
		l2_[l1 * l2_len_ + l2] = {true, frame};
	}

	// Walk the two levels. Returns the frame when both levels are present.
	std::optional<std::uint64_t> walk(std::uint64_t vpn) const {
		if (!in_range(vpn)) return std::nullopt;
		auto [l1, l2] = split(vpn);
		if (!l1_[l1]) return std::nullopt;
		const Entry& entry = l2_[l1 * l2_len_ + l2];
		return entry.present ? std::optional<std::uint64_t>(entry.frame) : std::nullopt;
	}

	std::uint32_t offset_bits() const { return offset_bits_; }

  private:
	// The table covers 2 * index_bits bits of page number.
	bool in_range(std::uint64_t vpn) const {
		return vpn < (std::uint64_t{1} << (2 * index_bits_));
	}

	std::pair<std::size_t, std::size_t> split(std::uint64_t vpn) const {
		std::uint64_t mask = (std::uint64_t{1} << index_bits_) - 1;
		std::size_t l2 = static_cast<std::size_t>(vpn & mask);
		std::size_t l1 = static_cast<std::size_t>((vpn >> index_bits_) & mask);
		return {l1, l2};
	}

	std::uint32_t offset_bits_;
	std::uint32_t index_bits_;
	std::vector<bool> l1_;
	std::vector<Entry> l2_;
	std::size_t l2_len_;
};

// A small, fully associative TLB with least-recently-used replacement. The
// vector holds (page number, frame) pairs, most recently used first.
class Tlb {
  public:
	explicit Tlb(std::size_t entries) : entries_(entries) {}

	std::size_t entries() const { return entries_; }
	std::size_t size() const { return order_.size(); }
	bool empty() const { return order_.empty(); }

	// The frame for a page number, if the TLB holds it.
	std::optional<std::uint64_t> lookup(std::uint64_t vpn) const {
		for (const auto& [v, f] : order_) {
			if (v == vpn) return f;
		}
		return std::nullopt;
	}

	// Record a hit or a fill: move the page number to the front, evicting the
	// least recently used entry when the TLB is full.
	void touch(std::uint64_t vpn, std::uint64_t frame) {
		order_.erase(std::remove_if(order_.begin(), order_.end(),
		                            [&](const auto& e) { return e.first == vpn; }),
		             order_.end());
		order_.insert(order_.begin(), {vpn, frame});
		if (order_.size() > entries_) order_.resize(entries_);
	}

	const std::vector<std::pair<std::uint64_t, std::uint64_t>>& order() const { return order_; }

  private:
	std::size_t entries_;
	std::vector<std::pair<std::uint64_t, std::uint64_t>> order_;
};

// What one access did.
enum class Kind { Hit, Walk, Fault };

struct Outcome {
	Kind kind;
	std::uint64_t frame = 0;

	static Outcome hit(std::uint64_t f) { return {Kind::Hit, f}; }
	static Outcome walk(std::uint64_t f) { return {Kind::Walk, f}; }
	static Outcome fault() { return {Kind::Fault, 0}; }

	bool operator==(const Outcome& o) const { return kind == o.kind && frame == o.frame; }
};

// Running counts for a stream of accesses.
struct Stats {
	std::uint64_t hits = 0;
	std::uint64_t walks = 0;
	std::uint64_t faults = 0;

	// Every TLB miss leads to a walk or a fault.
	std::uint64_t misses() const { return walks + faults; }
	std::uint64_t accesses() const { return hits + misses(); }
};

// The translation path: a TLB in front of a page table.
class Mmu {
  public:
	Mmu(std::uint32_t offset_bits, std::uint32_t index_bits, std::size_t tlb_entries)
	    : tlb(tlb_entries), table(offset_bits, index_bits) {}

	std::uint64_t page_size() const { return table.page_size(); }

	// Translate one virtual address and record what happened.
	Outcome access(std::uint64_t vaddr) {
		std::uint64_t vpn = vaddr >> table.offset_bits();
		if (auto frame = tlb.lookup(vpn)) {
			tlb.touch(vpn, *frame);
			++stats.hits;
			return Outcome::hit(*frame);
		}
		if (auto frame = table.walk(vpn)) {
			tlb.touch(vpn, *frame);
			++stats.walks;
			return Outcome::walk(*frame);
		}
		++stats.faults;
		return Outcome::fault();
	}

	Tlb tlb;
	PageTable table;
	Stats stats;
};

// How much memory a TLB covers: entries times page size, in bytes.
std::uint64_t tlb_reach(std::uint64_t entries, std::uint64_t page_size) {
	return entries * page_size;
}

// Reassemble a physical address: the frame, then the original offset.
std::uint64_t physical_address(std::uint64_t vaddr, std::uint64_t frame,
                               std::uint32_t offset_bits) {
	std::uint64_t offset = vaddr & ((std::uint64_t{1} << offset_bits) - 1);
	return (frame << offset_bits) | offset;
}

Mmu build(std::uint32_t offset_bits, std::uint32_t index_bits, std::size_t tlb_entries,
          const std::vector<std::uint64_t>& pages) {
	Mmu m(offset_bits, index_bits, tlb_entries);
	for (std::size_t i = 0; i < pages.size(); ++i) m.table.map(pages[i], 100 + i);
	return m;
}

}  // namespace

int main() {
	// A known stream pins the hit and walk counts.
	{
		std::vector<std::uint64_t> pages = {0, 1, 2, 3, 4, 5, 6, 7};
		Mmu m = build(12, 4, 4, pages);
		std::vector<std::uint64_t> stream = {0x1000, 0x1004, 0x1008, 0x2000, 0x3000, 0x4000,
		                                     0x5000, 0x1000, 0x6000, 0x7000, 0x0000};
		for (std::uint64_t a : stream) m.access(a);
		CHECK(m.stats.hits == 2);
		CHECK(m.stats.walks == 9);
		CHECK(m.stats.faults == 0);
		CHECK(m.stats.misses() == 9);
		CHECK(m.stats.accesses() == 11);
	}
	std::cout << "known stream: ok\n";

	// An unmapped page faults.
	{
		std::vector<std::uint64_t> pages = {0, 1, 2, 3, 4, 5, 6, 7};
		Mmu m = build(12, 4, 4, pages);
		CHECK(m.access(0x1000) == Outcome::walk(101));
		CHECK(m.access(0x9000) == Outcome::fault());
		CHECK(m.stats.hits == 0);
		CHECK(m.stats.walks == 1);
		CHECK(m.stats.faults == 1);
	}
	std::cout << "unmapped page: ok\n";

	// A larger page size covers more.
	{
		std::vector<std::uint64_t> stream = {0x0, 0x1000, 0x2000, 0x3000,
		                                     0x4000, 0x5000, 0x6000, 0x7000};

		// 4 KiB pages: eight distinct pages, so eight walks and no reuse.
		Mmu small = build(12, 4, 4, {0, 1, 2, 3, 4, 5, 6, 7});
		for (std::uint64_t a : stream) small.access(a);
		CHECK(small.stats.walks == 8);
		CHECK(small.stats.hits == 0);

		// 2 MiB pages: all eight addresses fall in page 0, so one walk and seven hits.
		Mmu big = build(21, 4, 4, {0});
		for (std::uint64_t a : stream) big.access(a);
		CHECK(big.stats.walks == 1);
		CHECK(big.stats.hits == 7);
	}
	std::cout << "larger page size: ok\n";

	// TLB reach is entries times page size.
	CHECK(tlb_reach(64, 4096) == 262144);
	CHECK(tlb_reach(64, 2 * 1024 * 1024) == 134217728);
	CHECK(tlb_reach(1536, 4096) == 6291456);
	std::cout << "tlb reach: ok\n";

	// The physical address keeps the offset.
	{
		std::uint64_t pa = physical_address(0x1abc, 101, 12);
		CHECK(pa == ((std::uint64_t{101} << 12) | 0xabc));
		CHECK((pa & 0xfff) == 0xabc);
	}
	std::cout << "physical address: ok\n";

	// The TLB evicts the least recently used.
	{
		Tlb t(2);
		t.touch(1, 101);
		t.touch(2, 102);
		t.touch(1, 101);  // page 1 is now most recent
		t.touch(3, 103);  // so page 2 is evicted
		CHECK(t.lookup(1) == std::optional<std::uint64_t>(101));
		CHECK(t.lookup(2) == std::nullopt);
		CHECK(t.lookup(3) == std::optional<std::uint64_t>(103));
		CHECK(t.size() == 2);
	}
	std::cout << "tlb eviction: ok\n";

	std::cout << "all virtual memory checks passed\n";
	return 0;
}
