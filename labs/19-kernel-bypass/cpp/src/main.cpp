// Lab 13: a single-producer single-consumer packet ring and a copy-count model.
//
// The ring is the shared structure at the heart of every bypass path: a producer
// writes a slot and then publishes its index, a consumer reads the slot and then
// publishes its own. The copy model turns the receive paths into a number of
// software copies per byte, so the chart in the module is the same arithmetic as
// the code. This side stays single-threaded and proves the index arithmetic and the
// wrap, where the off-by-one bugs live; the ordering proof across cores is in the
// Rust twin and in lab 17.

#include <cassert>
#include <cstdint>
#include <iostream>
#include <optional>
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

// A fixed-capacity ring of packet slots, indexed by a producer and a consumer
// counter. The counters are the release and acquire points in the real structure;
// here they are the ordering to get right.
class Ring {
public:
	// Capacity must be a power of two, so the wrap is a mask and not a division.
	explicit Ring(std::size_t capacity) : slots_(capacity), mask_(capacity - 1) {
		assert((capacity & (capacity - 1)) == 0 && "capacity must be a power of two");
	}

	std::size_t capacity() const { return slots_.size(); }

	// How many slots hold a packet that has not been consumed.
	std::size_t len() const { return static_cast<std::size_t>(produced_ - consumed_); }
	bool is_empty() const { return produced_ == consumed_; }
	bool is_full() const { return len() == slots_.size(); }

	// Try to enqueue one packet. A full ring refuses, which is the backpressure the
	// producer must handle.
	bool push(std::uint64_t packet) {
		if (is_full()) {
			return false;
		}
		slots_[static_cast<std::size_t>(produced_) & mask_] = packet;
		// Publish only after the slot is written.
		++produced_;
		return true;
	}

	// Dequeue one packet, or nullopt when the ring is empty.
	std::optional<std::uint64_t> pop() {
		if (is_empty()) {
			return std::nullopt;
		}
		const std::uint64_t packet = slots_[static_cast<std::size_t>(consumed_) & mask_];
		// Publish only after the slot is read.
		++consumed_;
		return packet;
	}

	// Drain up to `batch` packets in one pass, the poll-mode consumer's loop.
	std::vector<std::uint64_t> drain(std::size_t batch) {
		std::vector<std::uint64_t> out;
		for (std::size_t i = 0; i < batch; ++i) {
			auto p = pop();
			if (!p) {
				break;
			}
			out.push_back(*p);
		}
		return out;
	}

private:
	std::vector<std::uint64_t> slots_;
	std::size_t mask_;
	std::uint64_t produced_ = 0;
	std::uint64_t consumed_ = 0;
};

// Push `packets` (0..n) into the ring and report how many were dropped when it
// filled. The dropped count is the cost of a producer faster than its consumer.
std::pair<std::uint64_t, std::uint64_t> produce_n(Ring& ring, std::uint64_t packets) {
	std::uint64_t pushed = 0;
	std::uint64_t dropped = 0;
	for (std::uint64_t p = 0; p < packets; ++p) {
		if (ring.push(p)) {
			++pushed;
		} else {
			++dropped;
		}
	}
	return {pushed, dropped};
}

// A receive path, from the full kernel stack to full bypass.
enum class Path { Socket, IoUring, AfXdp, Dpdk, Rdma };

// Software copies of each received byte on this path.
std::uint32_t copies(Path p) {
	switch (p) {
		case Path::Socket:
			return 2; // into the socket buffer, then into the app
		case Path::IoUring:
			return 1; // one copy, batched submission
		case Path::AfXdp:
			return 1; // zero-copy mode brings this to 0
		case Path::Dpdk:
			return 0; // the app reads the ring directly
		case Path::Rdma:
			return 0; // the card writes into app memory
	}
	return 0;
}

// Kernel crossings per message on this path.
std::uint32_t syscalls_per_message(Path p) {
	switch (p) {
		case Path::Socket:
			return 1; // recv
		case Path::IoUring:
			return 0; // batched, amortized over many
		case Path::AfXdp:
			return 0;
		case Path::Dpdk:
			return 0;
		case Path::Rdma:
			return 0;
	}
	return 0;
}

int main() {
	std::cout << "lab 13: the packet ring and the copy-count model\n";

	// packets come out in the order they went in.
	{
		Ring ring(4);
		for (std::uint64_t p = 0; p < 4; ++p) {
			CHECK(ring.push(p));
		}
		std::vector<std::uint64_t> out;
		while (auto p = ring.pop()) {
			out.push_back(*p);
		}
		CHECK((out == std::vector<std::uint64_t>{0, 1, 2, 3}));
		std::cout << "  in-order -> 0,1,2,3 out\n";
	}

	// a full ring drops and reports it.
	{
		Ring ring(4);
		auto [pushed, dropped] = produce_n(ring, 6);
		CHECK(pushed == 4);
		CHECK(dropped == 2);
		CHECK(ring.len() == 4);
		CHECK(ring.is_full());
		std::cout << "  overflow -> pushed 4, dropped 2\n";
	}

	// the ring wraps and keeps the order.
	{
		Ring ring(4);
		bool ok = true;
		for (std::uint64_t p = 0; p < 10; ++p) {
			ok = ok && ring.push(p);
			auto got = ring.pop();
			ok = ok && got.has_value() && *got == p;
		}
		CHECK(ok);
		CHECK(ring.is_empty());
		std::cout << "  wrap -> order preserved over 10 pushes\n";
	}

	// draining a batch stops at the end.
	{
		Ring ring(8);
		produce_n(ring, 10); // 8 fit, 2 dropped
		auto first = ring.drain(4);
		CHECK((first == std::vector<std::uint64_t>{0, 1, 2, 3}));
		CHECK(ring.len() == 4);
		auto rest = ring.drain(100);
		CHECK((rest == std::vector<std::uint64_t>{4, 5, 6, 7}));
		CHECK(ring.is_empty());
		std::cout << "  drain -> 4 then 4, then empty\n";
	}

	// the copy model matches the bypass spectrum.
	{
		CHECK(copies(Path::Socket) == 2);
		CHECK(copies(Path::IoUring) == 1);
		CHECK(copies(Path::AfXdp) == 1);
		CHECK(copies(Path::Dpdk) == 0);
		CHECK(copies(Path::Rdma) == 0);
		CHECK(syscalls_per_message(Path::Socket) == 1);
		CHECK(syscalls_per_message(Path::IoUring) == 0);
		std::cout << "  copies -> socket 2, io_uring 1, dpdk 0\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
