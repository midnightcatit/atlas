"""Run the model through the two classic C bugs, then show RAII freeing on the
normal and the error path, so the difference between manual and automatic lifetime
is a printed result and not a claim."""

from lifetime import Arena, DoubleFree, UseAfterFree, process


def main() -> None:
    print('the toy arena: four blocks, alloc and free by handle')

    a = Arena(4)
    h = a.alloc(32)
    print(f'  alloc(32) -> handle {h}, live {a.live()}')
    a.free(h)
    print(f'  free({h}) -> live {a.live()}')

    a = Arena(4)
    h = a.alloc(32)
    a.free(h)
    try:
        a.use_block(h)
    except UseAfterFree as e:
        print(f'  use({h}) after free -> caught: {type(e).__name__}({e.args[0]})')
    try:
        a.free(h)
    except DoubleFree as e:
        print(f'  free({h}) twice    -> caught: {type(e).__name__}({e.args[0]})')

    a = Arena(4)
    _leaked = a.alloc(64)
    print(f'  alloc(64) and never free -> live {a.live()} (a leak)')

    print('\nRAII: the block is freed by the scope, not by the caller')
    a = Arena(4)
    size = process(a, False)
    print(f'  process(ok)    -> returned {size}, live {a.live()}')
    a = Arena(4)
    try:
        process(a, True)
    except RuntimeError:
        pass
    print(f'  process(fail)  -> raised, live {a.live()} (nothing leaked)')


if __name__ == '__main__':
    main()
