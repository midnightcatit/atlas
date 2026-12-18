"""Show the parser, the round-trip property, and what the fuzzer does."""

import random

from parser import ParseError, parse, random_ast, to_string


def main() -> None:
    src = '(1+2)*3 - 4'
    ast = parse(src)
    print(f'parsed:    {src}')
    print(f'tree:      {ast}')
    print(f'printed:   {to_string(ast)}')
    print(f'reparsed:  {parse(to_string(ast)) == ast}')

    rng = random.Random(1234)
    checked = 0
    for _ in range(200):
        tree = random_ast(rng)
        assert parse(to_string(tree)) == tree
        checked += 1
    print(f'\nproperty:  {checked} random trees round-trip through print and parse')

    rng = random.Random(99)
    alphabet = '0123456789+-*() xyz@#'
    accepted = errors = 0
    for _ in range(3000):
        n = rng.randint(0, 12)
        s = ''.join(rng.choice(alphabet) for _ in range(n))
        try:
            parse(s)
            accepted += 1
        except ParseError:
            errors += 1
    print(f'fuzzer:    {accepted} accepted, {errors} clean ParseError, 0 other exceptions')


if __name__ == '__main__':
    main()
