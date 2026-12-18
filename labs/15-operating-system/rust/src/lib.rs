//! Lab 09: a tiny round-robin scheduler and a syscall-cost model.
//!
//! The scheduler runs one core and a fixed time quantum. Each ready task takes the
//! quantum in turn, works for at most its remaining time, and either finishes or
//! goes back to the end of the line. The cost model charges a crossing for each
//! system call and a switch for each call that blocks, so the difference between a
//! loop that stays in user space and one that calls out is a number, not a claim.

/// What a task is doing right now.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum State {
	Ready,
	Blocked,
	Done,
}

/// One runnable unit: an id, how much work it has left, and its state.
#[derive(Clone, Copy, Debug)]
pub struct Task {
	pub id: u32,
	pub remaining: u64,
	pub state: State,
}

impl Task {
	fn new(id: usize, remaining: u64) -> Self {
		Self {
			id: id as u32,
			remaining,
			state: if remaining == 0 { State::Done } else { State::Ready },
		}
	}
}

/// A round-robin scheduler over one core.
pub struct Scheduler {
	pub quantum: u64,
	pub clock: u64,
	pub tasks: Vec<Task>,
	cursor: usize,
}

impl Scheduler {
	/// Build a scheduler from a quantum and the initial work of each task.
	pub fn new(quantum: u64, work: &[u64]) -> Self {
		assert!(quantum >= 1, "a quantum of zero would never finish");
		let tasks = work.iter().enumerate().map(|(i, &w)| Task::new(i, w)).collect();
		Self { quantum, clock: 0, tasks, cursor: 0 }
	}

	/// The next ready task at or after the cursor, or None when nothing can run.
	/// A blocked task is skipped, which is how one task waiting on the kernel lets
	/// the others keep the core.
	fn next_ready(&self) -> Option<usize> {
		let n = self.tasks.len();
		if n == 0 {
			return None;
		}
		(0..n)
			.map(|off| (self.cursor + off) % n)
			.find(|&i| self.tasks[i].state == State::Ready)
	}

	/// Run one slice: pick the next ready task, let it work, and advance the clock
	/// by a full quantum, because the slice is spent whether the task used it all or
	/// not. Returns the task id and how much work it actually did.
	pub fn step(&mut self) -> Option<(u32, u64)> {
		let i = self.next_ready()?;
		let ran = self.tasks[i].remaining.min(self.quantum);
		self.tasks[i].remaining -= ran;
		if self.tasks[i].remaining == 0 {
			self.tasks[i].state = State::Done;
		}
		self.clock += self.quantum;
		self.cursor = (i + 1) % self.tasks.len();
		Some((self.tasks[i].id, ran))
	}

	/// Run until no ready task remains, recording every slice in order.
	pub fn run(&mut self) -> Vec<(u32, u64)> {
		let mut out = Vec::new();
		while let Some(slice) = self.step() {
			out.push(slice);
		}
		out
	}

	/// Mark a task blocked, as a blocking syscall would.
	pub fn block(&mut self, id: u32) {
		if let Some(t) = self.tasks.iter_mut().find(|t| t.id == id) {
			if t.state == State::Ready {
				t.state = State::Blocked;
			}
		}
	}

	/// Mark a blocked task ready again, as a completed syscall would.
	pub fn unblock(&mut self, id: u32) {
		if let Some(t) = self.tasks.iter_mut().find(|t| t.id == id) {
			if t.state == State::Blocked {
				t.state = State::Ready;
			}
		}
	}

	pub fn finished(&self) -> bool {
		self.tasks.iter().all(|t| t.state == State::Done)
	}

	pub fn ticks(&self) -> u64 {
		self.clock
	}
}

/// The cost of crossing the kernel boundary, in cycles.
#[derive(Clone, Copy, Debug)]
pub struct Costs {
	pub entry: u64,
	pub exit: u64,
	pub switch: u64,
}

impl Costs {
	/// A syscall that returns to the same thread pays the entry and the exit.
	pub fn crossing(&self) -> u64 {
		self.entry + self.exit
	}

	/// Total cost of `calls` non-blocking syscalls.
	pub fn nonblocking(&self, calls: u64) -> u64 {
		calls * self.crossing()
	}

	/// Total cost of `calls` syscalls that block, so a switch runs on top.
	pub fn blocking(&self, calls: u64) -> u64 {
		calls * (self.crossing() + self.switch)
	}
}

/// Cycles for a loop that never crosses into the kernel.
pub fn user_only(iterations: u64, work_per_iteration: u64) -> u64 {
	iterations * work_per_iteration
}

/// Cycles for the same loop with `calls` syscalls, `blocks` of which block.
pub fn with_calls(
	iterations: u64,
	work_per_iteration: u64,
	calls: u64,
	blocks: u64,
	costs: Costs,
) -> u64 {
	assert!(blocks <= calls, "there cannot be more blocking calls than calls");
	user_only(iterations, work_per_iteration)
		+ costs.nonblocking(calls - blocks)
		+ costs.blocking(blocks)
}

/// How many times slower the crossing loop is than the pure user loop.
pub fn slowdown(
	iterations: u64,
	work_per_iteration: u64,
	calls: u64,
	blocks: u64,
	costs: Costs,
) -> f64 {
	let base = user_only(iterations, work_per_iteration);
	if base == 0 {
		return 0.0;
	}
	with_calls(iterations, work_per_iteration, calls, blocks, costs) as f64 / base as f64
}
