"""Reproduce the two classic C bugs against the model, and show RAII freeing on both
the normal and the error path."""

from lifetime import Arena, DoubleFree, Guard, UseAfterFree, process


def expect(error, fn):
    """Run fn and return the caught error, or raise if it did not fail."""
    try:
        fn()
    except error as e:
        return e
    raise AssertionError(f'expected {error.__name__}')


def test_alloc_and_free_leave_no_live_blocks():
    a = Arena(4)
    h = a.alloc(32)
    assert a.live() == 1
    a.free(h)
    assert a.live() == 0


def test_use_after_free_is_caught():
    a = Arena(4)
    h = a.alloc(32)
    a.free(h)
    err = expect(UseAfterFree, lambda: a.use_block(h))
    assert err.args[0] == h


def test_double_free_is_caught():
    a = Arena(4)
    h = a.alloc(32)
    a.free(h)
    expect(DoubleFree, lambda: a.free(h))


def test_a_block_never_freed_is_a_leak():
    a = Arena(4)
    _h = a.alloc(32)
    assert a.live() == 1


def test_raii_frees_on_the_normal_path():
    a = Arena(4)
    assert process(a, False) == 16
    assert a.live() == 0


def test_raii_frees_on_the_error_path():
    a = Arena(4)
    expect(RuntimeError, lambda: process(a, True))
    assert a.live() == 0


def test_two_guards_hold_two_blocks_then_release_both():
    a = Arena(4)
    first = Guard(a, 8)
    second = Guard(a, 8)
    assert a.live() == 2
    first.close()
    second.close()
    assert a.live() == 0
