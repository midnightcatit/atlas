"""Show one expression through every stage of the pipeline: tokens, tree, folded
tree, bytecode with and without folding, and the result."""

from minicomp import compile, eval_source, fold, lex, parse, run

SRC = '2*3+4*(5-1)'


def main() -> None:
    print(f'source: {SRC}')

    tokens = lex(SRC)
    print(f'\ntokens:  {tokens}')

    tree = parse(tokens)
    print(f'\ntree:    {tree}')

    folded = fold(tree)
    print(f'folded:  {folded}')

    code = compile(tree)
    print(f'\nbytecode (unfolded, {len(code)} ops):  {code}')
    print(f'bytecode (folded,   {len(compile(folded))} ops):  {compile(folded)}')

    print(f'\nresult:  unfolded {run(code)}, folded {run(compile(folded))}')
    assert eval_source(SRC) == run(compile(folded))
    print('both pipelines agree')


if __name__ == '__main__':
    main()
