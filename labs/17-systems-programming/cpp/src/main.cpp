// Lab 11: a tiny allocator with a lifetime model, and RAII that frees on every
// exit path.
//
// The arena hands out numbered blocks and reclaims them on free. It refuses the
// two classic C bugs: a use of a freed block, and a free of a block that is
// already gone. A Guard ties a block to a scope, so the free runs when the scope
// ends, including when the scope ends with an exception. The arena is shared
// through std::shared_ptr so several guards can hold several blocks at once,
// which a single owning reference would not allow.

#include <cstddef>
#include <iostream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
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

// The ways a manual-memory program goes wrong.
enum class LifetimeError { UseAfterFree, DoubleFree, NoSuchBlock };

const char* name(LifetimeError e) {
	switch (e) {
		case LifetimeError::UseAfterFree:
			return "UseAfterFree";
		case LifetimeError::DoubleFree:
			return "DoubleFree";
		case LifetimeError::NoSuchBlock:
			return "NoSuchBlock";
	}
	return "?";
}

struct Slot {
	bool live = false;
	std::size_t size = 0;
};

// The outcome of touching a block: a size on success, an error otherwise.
struct UseResult {
	bool ok = false;
	std::size_t size = 0;
	LifetimeError error = LifetimeError::NoSuchBlock;
};

// A fixed-size heap of blocks, with the bookkeeping C leaves to the programmer.
class Arena {
public:
	explicit Arena(std::size_t capacity) : slots_(capacity) {}

	// Take the first free block and return its handle. A full arena is an
	// allocation failure, not one of the lifetime bugs, so it is a plain nullopt.
	std::optional<std::size_t> alloc(std::size_t size) {
		for (std::size_t i = 0; i < slots_.size(); ++i) {
			if (!slots_[i].live) {
				slots_[i] = Slot{true, size};
				return i;
			}
		}
		return std::nullopt;
	}

	// Release a block. Freeing a block that is already free is the bug the model
	// catches, so it is a named error rather than a silent corruption.
	std::optional<LifetimeError> free(std::size_t handle) {
		if (handle >= slots_.size()) {
			return LifetimeError::NoSuchBlock;
		}
		if (!slots_[handle].live) {
			return LifetimeError::DoubleFree;
		}
		slots_[handle].live = false;
		return std::nullopt;
	}

	// Touch a block, as reading or writing it would. This is where a use after
	// free is caught in the model.
	UseResult use_block(std::size_t handle) const {
		if (handle >= slots_.size()) {
			return UseResult{false, 0, LifetimeError::NoSuchBlock};
		}
		if (!slots_[handle].live) {
			return UseResult{false, 0, LifetimeError::UseAfterFree};
		}
		return UseResult{true, slots_[handle].size, LifetimeError::NoSuchBlock};
	}

	// How many blocks are still live. At program end, this is the leak count.
	std::size_t live() const {
		std::size_t n = 0;
		for (const auto& s : slots_) {
			if (s.live) {
				++n;
			}
		}
		return n;
	}

private:
	std::vector<Slot> slots_;
};

// A shared handle to the arena, so more than one guard can own a block at once.
using SharedArena = std::shared_ptr<Arena>;

// A block tied to a scope. Destroying the guard frees the block, so the free runs
// on every exit path, the normal return, the early return, and the exception
// alike. The destructor is the whole point of the type.
class Guard {
public:
	// Allocate a block and take ownership of it.
	static std::optional<Guard> take(SharedArena arena, std::size_t size) {
		auto handle = arena->alloc(size);
		if (!handle) {
			return std::nullopt;
		}
		return Guard(std::move(arena), *handle);
	}

	Guard(Guard&& other) noexcept
	    : arena_(std::move(other.arena_)), handle_(other.handle_) {
		other.arena_ = nullptr;
	}
	Guard(const Guard&) = delete;
	Guard& operator=(const Guard&) = delete;

	// The handle is owned by the guard, so it cannot go stale here.
	UseResult use_block() const { return arena_->use_block(handle_); }

	std::size_t handle() const { return handle_; }

	~Guard() {
		// The block was owned by this guard, so this free cannot be a double free
		// unless the API was misused.
		if (arena_) {
			arena_->free(handle_);
		}
	}

private:
	Guard(SharedArena arena, std::size_t handle)
	    : arena_(std::move(arena)), handle_(handle) {}

	SharedArena arena_;
	std::size_t handle_;
};

// A function that allocates a block and may fail. The guard frees the block on the
// error path exactly as it does on success.
struct Outcome {
	bool ok = false;
	std::size_t size = 0;
	const char* error = nullptr;
};

Outcome process(const SharedArena& arena, bool fail) {
	auto guard = Guard::take(arena, 16);
	if (!guard) {
		return Outcome{false, 0, "out of blocks"};
	}
	auto used = guard->use_block();
	if (!used.ok) {
		return Outcome{false, 0, "block vanished"};
	}
	if (fail) {
		return Outcome{false, 0, "boom"};
	}
	return Outcome{true, used.size, nullptr};
}

// The same shape with an exception instead of a returned error, to show the guard
// still frees while the stack unwinds.
std::size_t process_or_throw(const SharedArena& arena, bool fail) {
	auto guard = Guard::take(arena, 16);
	if (!guard) {
		throw std::runtime_error("out of blocks");
	}
	if (fail) {
		throw std::runtime_error("boom");
	}
	return guard->use_block().size;
}

int main() {
	std::cout << "lab 11: the toy arena, the two lifetime bugs, and RAII\n";

	// alloc and free leave no live blocks.
	{
		auto a = std::make_shared<Arena>(4);
		auto h = a->alloc(32);
		CHECK(h.has_value());
		CHECK(a->live() == 1);
		a->free(*h);
		CHECK(a->live() == 0);
		std::cout << "  alloc then free -> live 0\n";
	}

	// use after free is caught.
	{
		auto a = std::make_shared<Arena>(4);
		auto h = *a->alloc(32);
		a->free(h);
		auto r = a->use_block(h);
		CHECK(!r.ok);
		CHECK(r.error == LifetimeError::UseAfterFree);
		std::cout << "  use after free -> caught: " << name(r.error) << "\n";
	}

	// double free is caught.
	{
		auto a = std::make_shared<Arena>(4);
		auto h = *a->alloc(32);
		a->free(h);
		auto e = a->free(h);
		CHECK(e.has_value());
		CHECK(*e == LifetimeError::DoubleFree);
		std::cout << "  free twice -> caught: " << name(*e) << "\n";
	}

	// a block never freed is a leak.
	{
		auto a = std::make_shared<Arena>(4);
		a->alloc(32);
		CHECK(a->live() == 1);
		std::cout << "  alloc and never free -> live 1 (a leak)\n";
	}

	// RAII frees on the normal path.
	{
		auto a = std::make_shared<Arena>(4);
		auto out = process(a, false);
		CHECK(out.ok);
		CHECK(out.size == 16);
		CHECK(a->live() == 0);
		std::cout << "  process(ok) -> returned " << out.size << ", live 0\n";
	}

	// RAII frees on the error path.
	{
		auto a = std::make_shared<Arena>(4);
		auto out = process(a, true);
		CHECK(!out.ok);
		CHECK(out.error == std::string("boom"));
		CHECK(a->live() == 0);
		std::cout << "  process(err) -> \"" << out.error << "\", live 0\n";
	}

	// RAII frees while an exception unwinds the stack.
	{
		auto a = std::make_shared<Arena>(4);
		bool caught = false;
		try {
			process_or_throw(a, true);
		} catch (const std::exception&) {
			caught = true;
		}
		CHECK(caught);
		CHECK(a->live() == 0);
		std::cout << "  process_or_throw -> exception, live 0\n";
	}

	// two guards hold two blocks then release both.
	{
		auto a = std::make_shared<Arena>(4);
		{
			auto first = Guard::take(a, 8);
			auto second = Guard::take(a, 8);
			CHECK(first.has_value() && second.has_value());
			CHECK(a->live() == 2);
		}
		CHECK(a->live() == 0);
		std::cout << "  two guards -> live 2 in scope, 0 after\n";
	}

	if (failures == 0) {
		std::cout << "all checks passed\n";
		return 0;
	}
	std::cerr << failures << " check(s) failed\n";
	return 1;
}
