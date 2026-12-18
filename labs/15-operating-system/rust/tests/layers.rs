//! Pin the schedule to an order worked out by hand, and the cost model to a sum
//! worked out by hand, so both are checked and not just printed.

use sched::{slowdown, user_only, with_calls, Costs, Scheduler, State};

#[test]
fn round_robin_interleaves_tasks_by_the_quantum() {
	// Three tasks of three units each, a quantum of two.
	let mut s = Scheduler::new(2, &[3, 3, 3]);
	let schedule = s.run();

	assert_eq!(
		schedule,
		vec![(0, 2), (1, 2), (2, 2), (0, 1), (1, 1), (2, 1)]
	);
	// Six slices, each charged the full quantum.
	assert_eq!(s.ticks(), 12);
	assert!(s.finished());
}

#[test]
fn a_larger_quantum_removes_the_interleaving() {
	// Two tasks of four units. A quantum of four runs each to completion in turn.
	let mut coarse = Scheduler::new(4, &[4, 4]);
	assert_eq!(coarse.run(), vec![(0, 4), (1, 4)]);

	// A quantum of one alternates every unit.
	let mut fine = Scheduler::new(1, &[4, 4]);
	assert_eq!(fine.run(), vec![(0, 1), (1, 1), (0, 1), (1, 1), (0, 1), (1, 1), (0, 1), (1, 1)]);
}

#[test]
fn a_blocked_task_is_skipped_until_it_is_ready() {
	let mut s = Scheduler::new(2, &[4, 4]);
	// Task 1 is blocked before anything runs.
	s.block(1);
	assert_eq!(s.tasks[1].state, State::Blocked);

	// Task 0 finishes alone; the blocked task never gets a slice.
	let first = s.step();
	assert_eq!(first, Some((0, 2)));
	let second = s.step();
	assert_eq!(second, Some((0, 2)));
	assert_eq!(s.step(), None);
	assert_eq!(s.tasks[1].state, State::Blocked);

	// Unblock and it runs to completion.
	s.unblock(1);
	assert_eq!(s.tasks[1].state, State::Ready);
	assert_eq!(s.step(), Some((1, 2)));
	assert_eq!(s.step(), Some((1, 2)));
}

#[test]
fn a_syscall_charges_its_entry_and_exit() {
	let costs = Costs { entry: 40, exit: 30, switch: 900 };
	assert_eq!(costs.crossing(), 70);

	// Ten calls that do not block cost ten crossings.
	assert_eq!(costs.nonblocking(10), 700);
	// A blocking call adds the switch.
	assert_eq!(costs.blocking(1), 970);
}

#[test]
fn a_loop_with_calls_reports_the_slowdown() {
	let costs = Costs { entry: 40, exit: 30, switch: 900 };
	let iterations = 1000;
	let work = 10;

	// Pure user space: 10,000 cycles.
	assert_eq!(user_only(iterations, work), 10_000);

	// 100 non-blocking calls add 7,000 cycles, for 1.7x.
	assert_eq!(with_calls(iterations, work, 100, 0, costs), 17_000);
	assert!((slowdown(iterations, work, 100, 0, costs) - 1.7).abs() < 1e-9);

	// One of those calls blocks, adding a switch on top.
	assert_eq!(with_calls(iterations, work, 100, 1, costs), 17_000 - 70 + 970);
}
