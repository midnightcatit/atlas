//! Reproduce the two classic C bugs against the model, and show RAII freeing on
//! both the normal and the error path.

use std::cell::RefCell;
use std::rc::Rc;

use own::{process, Arena, Guard, LifetimeError, SharedArena};

fn arena() -> SharedArena {
	Rc::new(RefCell::new(Arena::new(4)))
}

#[test]
fn alloc_and_free_leave_no_live_blocks() {
	let a = arena();
	let h = a.borrow_mut().alloc(32).unwrap();
	assert_eq!(a.borrow().live(), 1);
	a.borrow_mut().free(h).unwrap();
	assert_eq!(a.borrow().live(), 0);
}

#[test]
fn use_after_free_is_caught() {
	let a = arena();
	let h = a.borrow_mut().alloc(32).unwrap();
	a.borrow_mut().free(h).unwrap();
	assert_eq!(a.borrow().use_block(h), Err(LifetimeError::UseAfterFree(h)));
}

#[test]
fn double_free_is_caught() {
	let a = arena();
	let h = a.borrow_mut().alloc(32).unwrap();
	a.borrow_mut().free(h).unwrap();
	assert_eq!(a.borrow_mut().free(h), Err(LifetimeError::DoubleFree(h)));
}

#[test]
fn a_block_never_freed_is_a_leak() {
	let a = arena();
	let _h = a.borrow_mut().alloc(32).unwrap();
	// A program that ends here has leaked one block.
	assert_eq!(a.borrow().live(), 1);
}

#[test]
fn raii_frees_on_the_normal_path() {
	let a = arena();
	let size = process(Rc::clone(&a), false).unwrap();
	assert_eq!(size, 16);
	assert_eq!(a.borrow().live(), 0);
}

#[test]
fn raii_frees_on_the_error_path() {
	let a = arena();
	let result = process(Rc::clone(&a), true);
	assert_eq!(result, Err("boom"));
	// The early return still dropped the guard, so nothing leaked.
	assert_eq!(a.borrow().live(), 0);
}

#[test]
fn two_guards_hold_two_blocks_then_release_both() {
	let a = arena();
	{
		let _first = Guard::take(Rc::clone(&a), 8).unwrap();
		let _second = Guard::take(Rc::clone(&a), 8).unwrap();
		assert_eq!(a.borrow().live(), 2);
	}
	assert_eq!(a.borrow().live(), 0);
}
