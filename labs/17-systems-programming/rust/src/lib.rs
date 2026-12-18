//! Lab 11: a tiny allocator with a lifetime model, and RAII that frees on every
//! exit path.
//!
//! The arena hands out numbered blocks and reclaims them on free. It refuses the
//! two classic C bugs: a use of a freed block, and a free of a block that is
//! already gone. A `Guard` ties a block to a scope, so the free runs when the scope
//! ends, including when the scope ends with an error. The arena is shared through
//! `Rc<RefCell<..>>` so several guards can hold several blocks at once, which a
//! single `&mut` borrow would not allow.

use std::cell::RefCell;
use std::rc::Rc;

/// The ways a manual-memory program goes wrong.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LifetimeError {
	/// A handle was used after its block was freed. In C this is silent corruption.
	UseAfterFree(usize),
	/// A block was freed twice, which corrupts the allocator's own bookkeeping.
	DoubleFree(usize),
	/// The arena had no free block, or the handle never named one.
	NoSuchBlock(usize),
}

struct Slot {
	live: bool,
	size: usize,
}

/// A fixed-size heap of blocks, with the bookkeeping C leaves to the programmer.
pub struct Arena {
	slots: Vec<Slot>,
}

impl Arena {
	/// An arena with `capacity` blocks, all initially free.
	pub fn new(capacity: usize) -> Self {
		Self { slots: (0..capacity).map(|_| Slot { live: false, size: 0 }).collect() }
	}

	/// Take the first free block and return its handle.
	pub fn alloc(&mut self, size: usize) -> Result<usize, LifetimeError> {
		match self.slots.iter().position(|s| !s.live) {
			Some(i) => {
				self.slots[i] = Slot { live: true, size };
				Ok(i)
			}
			// A full arena is an allocation failure, not one of the lifetime bugs.
			None => Err(LifetimeError::NoSuchBlock(usize::MAX)),
		}
	}

	/// Release a block. Freeing a block that is already free is the bug Rust prevents.
	pub fn free(&mut self, handle: usize) -> Result<(), LifetimeError> {
		let slot = self.slots.get_mut(handle).ok_or(LifetimeError::NoSuchBlock(handle))?;
		if !slot.live {
			return Err(LifetimeError::DoubleFree(handle));
		}
		slot.live = false;
		Ok(())
	}

	/// Touch a block, as reading or writing it would. This is where a use after free
	/// is caught in the model.
	pub fn use_block(&self, handle: usize) -> Result<usize, LifetimeError> {
		let slot = self.slots.get(handle).ok_or(LifetimeError::NoSuchBlock(handle))?;
		if !slot.live {
			return Err(LifetimeError::UseAfterFree(handle));
		}
		Ok(slot.size)
	}

	/// How many blocks are still live. At program end, this is the leak count.
	pub fn live(&self) -> usize {
		self.slots.iter().filter(|s| s.live).count()
	}
}

impl Default for Arena {
	fn default() -> Self {
		Self::new(8)
	}
}

/// A shared handle to the arena, so more than one guard can own a block at once.
pub type SharedArena = Rc<RefCell<Arena>>;

/// A block tied to a scope. Dropping the guard frees the block, so the free runs on
/// every exit path, the normal return and the early return alike.
pub struct Guard {
	arena: SharedArena,
	pub handle: usize,
}

impl Guard {
	/// Allocate a block and take ownership of it.
	pub fn take(arena: SharedArena, size: usize) -> Result<Self, LifetimeError> {
		let handle = arena.borrow_mut().alloc(size)?;
		Ok(Self { arena, handle })
	}

	/// Use the block. The handle is owned by the guard, so it cannot go stale here.
	pub fn use_block(&self) -> Result<usize, LifetimeError> {
		self.arena.borrow().use_block(self.handle)
	}
}

impl Drop for Guard {
	fn drop(&mut self) {
		// The block was owned by this guard, so this free cannot be a double free
		// unless the API was misused.
		self.arena.borrow_mut().free(self.handle).ok();
	}
}

/// A function that allocates a block and may fail. The guard frees the block on the
/// error path exactly as it does on success.
pub fn process(arena: SharedArena, fail: bool) -> Result<usize, &'static str> {
	let guard = Guard::take(arena, 16).map_err(|_| "out of blocks")?;
	let size = guard.use_block().map_err(|_| "block vanished")?;
	if fail {
		return Err("boom");
	}
	Ok(size)
}
