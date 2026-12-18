"""Pin the pipeline to exact output: a known source string to a known token stream, a
known tree to a known bytecode, and a known program to a known result, with and
without the folding pass."""

from minicomp import compile, eval_folded, eval_source, fold, lex, parse, run


def test_lexes_numbers_and_operators():
    assert lex('12+3*(4)') == [
        ('num', 12), ('+', None), ('num', 3), ('*', None), ('(', None), ('num', 4), (')', None)
    ]
    try:
        lex('1 @ 2')
        raise AssertionError('expected SyntaxError')
    except SyntaxError:
        pass


def test_respects_precedence_and_parentheses():
    assert eval_source('1+2*3') == 7
    assert eval_source('(1+2)*3') == 9
    assert eval_source('10-4-3') == 3
    assert eval_source('2*3+1') == 7


def test_folding_collapses_a_constant_subtree_to_one_number():
    tree = parse(lex('1+2*3'))
    assert fold(tree) == ('num', 7)


def test_compiling_the_unfolded_tree_emits_a_postfix_walk():
    tree = parse(lex('1+2*3'))
    assert compile(tree) == [('push', 1), ('push', 2), ('push', 3), ('mul',), ('add',)]
    assert compile(fold(tree)) == [('push', 7)]


def test_the_folded_and_unfolded_programs_agree_on_the_result():
    for src in ['1+2*3', '(1+2)*3', '10-4-3', '2*3+1', '100/5/2']:
        assert eval_source(src) == eval_folded(src), src
    assert eval_folded('2*3+1') == 7


def test_the_vm_reports_underflow_and_a_dirty_stack():
    for bad in ([('add',)], [('push', 1), ('push', 2)], [('push', 1), ('push', 0), ('div',)]):
        try:
            run(bad)
            raise AssertionError('expected ValueError')
        except ValueError:
            pass
