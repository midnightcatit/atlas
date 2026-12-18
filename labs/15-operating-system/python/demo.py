"""Run a couple of schedules and a syscall-cost sweep, so the interleaving and the
slowdown are numbers and not claims."""

from scheduler import Costs, Scheduler, slowdown, user_only, with_calls


def show_schedule(quantum: int, work: list[int]) -> None:
    s = Scheduler(quantum, work)
    order = ' '.join(f't{task}:{ran}' for task, ran in s.run())
    print(f'  quantum {quantum:<3} work {work}  ->  {order}   ({s.ticks()} ticks)')


def main() -> None:
    print('round-robin, three tasks of three units')
    for q in (1, 2, 3):
        show_schedule(q, [3, 3, 3])

    print('\nblocked task: task 1 blocks before the run starts')
    s = Scheduler(2, [4, 4])
    s.block(1)
    print(f'  ran while blocked: {s.run()}   task 1 state: {s.tasks[1].state}')

    costs = Costs(entry=40, exit=30, switch=900)
    print(f'\nsyscall cost model: entry {costs.entry}, exit {costs.exit}, switch {costs.switch} cycles')
    iterations, work = 1000, 10
    print(f'  user only         {user_only(iterations, work):>10} cycles')
    for calls in (1, 10, 100):
        total = with_calls(iterations, work, calls, 0, costs)
        print(f'  {calls:>3} calls        {total:>10} cycles   {slowdown(iterations, work, calls, 0, costs):.2f}x')
    print(f'  1 of 100 blocks   {with_calls(iterations, work, 100, 1, costs):>10} cycles')


if __name__ == '__main__':
    main()
