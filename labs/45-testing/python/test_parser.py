"""An example test, a property test, and a fuzzer, over the same parser."""

import random

from parser import ParseError, parse, random_ast, to_string


def test_known_expressions():
    assert to_string(parse('1+2')) == '(1 + 2)'
    assert to_string(parse('(1+2)*3')) == '((1 + 2) * 3)'
    assert parse(' 7 ') == ('num', 7)


def test_bad_input_raises_parse_error():
    for bad in ['', '(', '1+', '*3', '1 2', '1+@']:
        raised = False
        try:
            parse(bad)
        except ParseError:
            raised = True
        assert raised, bad


def test_property_print_parse_round_trips():
    rng = random.Random(1234)
    for _ in range(300):
        ast = random_ast(rng)
        assert parse(to_string(ast)) == ast


def test_fuzzer_never_crashes_other_than_parse_error():
    rng = random.Random(99)
    alphabet = '0123456789+-*() xyz@#'
    for _ in range(3000):
        n = rng.randint(0, 12)
        s = ''.join(rng.choice(alphabet) for _ in range(n))
        try:
            parse(s)
        except ParseError as e:
            assert 0 <= e.position <= len(s)
        # Any other exception would propagate and fail the test, which is the point.
