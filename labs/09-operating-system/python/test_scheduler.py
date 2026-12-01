"""Pin the schedule to an order worked out by hand, and the cost model to a sum
worked out by hand, so both are checked and not just printed."""

from scheduler import BLOCKED, READY, Costs, Scheduler, slowdown, user_only, with_calls


def test_round_robin_interleaves_tasks_by_the_quantum():
    s = Scheduler(2, [3, 3, 3])
    assert s.run() == [(0, 2), (1, 2), (2, 2), (0, 1), (1, 1), (2, 1)]
    assert s.ticks() == 12
    assert s.finished()


def test_a_larger_quantum_removes_the_interleaving():
    assert Scheduler(4, [4, 4]).run() == [(0, 4), (1, 4)]
    assert Scheduler(1, [4, 4]).run() == [
        (0, 1), (1, 1), (0, 1), (1, 1), (0, 1), (1, 1), (0, 1), (1, 1)
    ]


def test_a_blocked_task_is_skipped_until_it_is_ready():
    s = Scheduler(2, [4, 4])
    s.block(1)
    assert s.tasks[1].state == BLOCKED

    assert s.step() == (0, 2)
    assert s.step() == (0, 2)
    assert s.step() is None
    assert s.tasks[1].state == BLOCKED

    s.unblock(1)
    assert s.tasks[1].state == READY
    assert s.step() == (1, 2)
    assert s.step() == (1, 2)


def test_a_syscall_charges_its_entry_and_exit():
    costs = Costs(entry=40, exit=30, switch=900)
    assert costs.crossing() == 70
    assert costs.nonblocking(10) == 700
    assert costs.blocking(1) == 970


def test_a_loop_with_calls_reports_the_slowdown():
    costs = Costs(entry=40, exit=30, switch=900)
    assert user_only(1000, 10) == 10_000
    assert with_calls(1000, 10, 100, 0, costs) == 17_000
    assert abs(slowdown(1000, 10, 100, 0, costs) - 1.7) < 1e-9
    assert with_calls(1000, 10, 100, 1, costs) == 17_000 - 70 + 970
