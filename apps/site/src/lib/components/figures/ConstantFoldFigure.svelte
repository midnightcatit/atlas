<script lang="ts">
	/**
	 * The as-if rule as a pass you can see. A small arithmetic expression is compiled
	 * to stack-machine bytecode, with and without a constant-folding pass. Folding
	 * collapses any subexpression whose operands are all constants, so a constant
	 * expression becomes a single push. The result is identical; only the instruction
	 * count moves, which is exactly what the optimizer is allowed to do.
	 */
	type Token = { kind: 'num'; value: number } | { kind: '+' | '-' | '*' | '/' | '(' | ')' };
	type Expr = { kind: 'num'; value: number } | { kind: '+' | '-' | '*' | '/'; left: Expr; right: Expr };
	type OpKind = '+' | '-' | '*' | '/';
	type Op = { op: string; value?: number };

	const PRESETS = ['(2 + 3) * 4', '2 * 3 + 4 * 5', '((1 + 2) * (3 + 4)) - 5', '100 / (2 + 3)'];

	function lex(src: string): Token[] {
		const out: Token[] = [];
		let i = 0;
		while (i < src.length) {
			const c = src[i]!;
			if (c === ' ' || c === '\t' || c === '\n') {
				i += 1;
			} else if ('+-*/()'.includes(c)) {
				out.push({ kind: c as '+' | '-' | '*' | '/' | '(' | ')' });
				i += 1;
			} else if (c >= '0' && c <= '9') {
				let j = i;
				while (j < src.length && src[j]! >= '0' && src[j]! <= '9') j += 1;
				out.push({ kind: 'num', value: Number(src.slice(i, j)) });
				i = j;
			} else {
				throw new Error(`unexpected character ${c}`);
			}
		}
		return out;
	}

	function parse(tokens: Token[]): Expr {
		let pos = 0;
		const peek = () => tokens[pos];
		const bump = () => tokens[pos++];
		function factor(): Expr {
			const t = bump();
			if (!t) throw new Error('unexpected end');
			if (t.kind === 'num') return { kind: 'num', value: t.value! };
			if (t.kind === '(') {
				const e = expr();
				bump(); // ')'
				return e;
			}
			throw new Error('unexpected token');
		}
		function term(): Expr {
			let left = factor();
			while (peek() && (peek()!.kind === '*' || peek()!.kind === '/')) {
				const op = bump()!.kind as OpKind;
				left = { kind: op, left, right: factor() };
			}
			return left;
		}
		function expr(): Expr {
			let left = term();
			while (peek() && (peek()!.kind === '+' || peek()!.kind === '-')) {
				const op = bump()!.kind as OpKind;
				left = { kind: op, left, right: term() };
			}
			return left;
		}
		return expr();
	}

	function fold(e: Expr): Expr {
		if (e.kind === 'num') return e;
		const left = fold(e.left);
		const right = fold(e.right);
		if (left.kind === 'num' && right.kind === 'num') {
			const x = left.value;
			const y = right.value;
			if (e.kind === '+') return { kind: 'num', value: x + y };
			if (e.kind === '-') return { kind: 'num', value: x - y };
			if (e.kind === '*') return { kind: 'num', value: x * y };
			if (e.kind === '/' && y !== 0) return { kind: 'num', value: Math.trunc(x / y) };
		}
		return { kind: e.kind, left, right };
	}

	function compile(e: Expr, out: Op[] = []): Op[] {
		if (e.kind === 'num') {
			out.push({ op: 'push', value: e.value });
			return out;
		}
		compile(e.left, out);
		compile(e.right, out);
		out.push({ op: { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div' }[e.kind]! });
		return out;
	}

	function run(ops: Op[]): number {
		const stack: number[] = [];
		for (const o of ops) {
			if (o.op === 'push') {
				stack.push(o.value!);
				continue;
			}
			const b = stack.pop()!;
			const a = stack.pop()!;
			if (o.op === 'add') stack.push(a + b);
			else if (o.op === 'sub') stack.push(a - b);
			else if (o.op === 'mul') stack.push(a * b);
			else stack.push(Math.trunc(a / b));
		}
		return stack[0]!;
	}

	let source = $state(PRESETS[0]!);
	let folding = $state(false);

	const ops = $derived(compile(folding ? fold(parse(lex(source))) : parse(lex(source))));
	const result = $derived(run(ops));
	const label = (o: Op) => (o.op === 'push' ? `push ${o.value}` : o.op);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Constant folding, the as-if rule you can see</h3>
		<p class="lede">
			Pick an expression and toggle the folding pass. Folding collapses constant subexpressions, so
			the bytecode shrinks while the result stays the same.
		</p>
	</div>

	<div class="controls" role="group" aria-label="Expressions">
		{#each PRESETS as p (p)}
			<button type="button" aria-pressed={source === p} onclick={() => (source = p)}>{p}</button>
		{/each}
	</div>

	<label class="switch">
		<input type="checkbox" checked={folding} onchange={(e) => (folding = e.currentTarget.checked)} />
		constant folding
	</label>

	<div class="stage">
		<p class="code-source">{source}</p>
		<div class="ops">
			{#each ops as o, i (i)}
				<span class="op-chip" class:push={o.op === 'push'}>{label(o)}</span>
			{/each}
		</div>
	</div>

	<div class="readout" aria-live="polite">
		<span>Instructions</span><b class="tabular">{ops.length}</b>
		<span class="op">·</span>
		<span>Result</span><b class="tabular">{result}</b>
	</div>

	<figcaption>
		Without folding, every operator becomes an instruction and every number a push. With folding, any
		subexpression whose operands are all constants is evaluated at compile time, so the whole
		expression collapses to a single push and the result is unchanged. This is the as-if rule at work:
		the compiler may replace the program with anything that behaves the same. The same reasoning is
		what lets dead code elimination delete a benchmark that never uses its result, and it is why a
		value the optimizer cannot see through has to be made observable on purpose.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1.1rem 0.7rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin: 0.7rem 0 0.2rem;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.75rem;
		font: inherit;
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.controls button[aria-pressed='true'] {
		border-color: var(--signal);
		color: var(--signal);
		background: color-mix(in oklab, var(--signal) 10%, var(--die));
	}
	.switch {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		margin: 0.6rem 0 0.2rem;
		font-size: 0.85rem;
		color: var(--ink);
	}
	.stage {
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		padding: 0.7rem 0.8rem;
		margin-top: 0.4rem;
	}
	.code-source {
		margin: 0 0 0.6rem;
		font-family: var(--font-data);
		font-size: 0.9rem;
		color: var(--ink);
	}
	.ops {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.op-chip {
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--ink);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.15rem 0.55rem;
	}
	.op-chip.push {
		color: var(--copper);
		border-color: color-mix(in oklab, var(--copper) 45%, transparent);
	}
	.readout {
		display: flex;
		align-items: baseline;
		gap: 0.55rem;
		font-size: 0.82rem;
		color: var(--steel);
		flex-wrap: wrap;
		margin-top: 0.7rem;
	}
	.readout b {
		font-size: 1rem;
		color: var(--ink);
	}
	.op {
		color: var(--hairline-strong);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
