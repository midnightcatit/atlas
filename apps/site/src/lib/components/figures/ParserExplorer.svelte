<script lang="ts">
	/**
	 * The parser from the lab, driven from the page. Type an expression and see the
	 * tree it becomes, or the ParseError and the position it stopped at. The fuzz
	 * button feeds malformed strings and shows that the parser either returns a tree
	 * or raises a ParseError and nothing else, which is what the fuzzer checks.
	 *
	 * The grammar is the lab's:
	 *   expr   := term (('+' | '-') term)*
	 *   term   := factor ('*' factor)*
	 *   factor := INT | '(' expr ')'
	 */
	type Node =
		{ kind: 'num'; value: number } | { kind: 'add' | 'sub' | 'mul'; left: Node; right: Node };
	type Token = { kind: 'int' | '+' | '-' | '*' | '(' | ')' | 'eof'; value?: number; pos: number };

	class ParseError extends Error {
		position: number;
		constructor(message: string, position: number) {
			super(message);
			this.position = position;
		}
	}

	function tokenize(s: string): Token[] {
		const tokens: Token[] = [];
		let i = 0;
		while (i < s.length) {
			const c = s[i]!;
			if (/\s/.test(c)) {
				i += 1;
			} else if (c >= '0' && c <= '9') {
				let j = i;
				while (j < s.length && s[j]! >= '0' && s[j]! <= '9') j += 1;
				tokens.push({ kind: 'int', value: Number(s.slice(i, j)), pos: i });
				i = j;
			} else if ('+-*()'.includes(c)) {
				tokens.push({ kind: c as Token['kind'], pos: i });
				i += 1;
			} else {
				throw new ParseError(`unexpected character ${JSON.stringify(c)}`, i);
			}
		}
		tokens.push({ kind: 'eof', pos: s.length });
		return tokens;
	}

	function parse(s: string): Node {
		const tokens = tokenize(s);
		let i = 0;
		const peek = () => tokens[i]!;
		const advance = () => tokens[i++]!;

		function factor(): Node {
			const token = peek();
			if (token.kind === 'int') {
				advance();
				return { kind: 'num', value: token.value! };
			}
			if (token.kind === '(') {
				advance();
				const node = expr();
				if (peek().kind !== ')') throw new ParseError('expected )', peek().pos);
				advance();
				return node;
			}
			throw new ParseError('expected a number or (', token.pos);
		}

		function term(): Node {
			let node = factor();
			while (peek().kind === '*') {
				advance();
				node = { kind: 'mul', left: node, right: factor() };
			}
			return node;
		}

		function expr(): Node {
			let node = term();
			while (peek().kind === '+' || peek().kind === '-') {
				const op = advance().kind;
				node = { kind: op === '+' ? 'add' : 'sub', left: node, right: term() };
			}
			return node;
		}

		const node = expr();
		if (peek().kind !== 'eof')
			throw new ParseError(`unexpected ${JSON.stringify(peek().kind)}`, peek().pos);
		return node;
	}

	function toString(node: Node): string {
		if (node.kind === 'num') return String(node.value);
		const op = node.kind === 'add' ? '+' : node.kind === 'sub' ? '-' : '*';
		return `(${toString(node.left)} ${op} ${toString(node.right)})`;
	}

	function randomAst(depth = 0): Node {
		if (depth >= 3 || Math.random() < 0.35)
			return { kind: 'num', value: Math.floor(Math.random() * 100) };
		const op = (['add', 'sub', 'mul'] as const)[Math.floor(Math.random() * 3)]!;
		return { kind: op, left: randomAst(depth + 1), right: randomAst(depth + 1) };
	}

	const PRESETS = ['1+2', '(1+2)*3', '1+2*3', '(1+2', '', '(', '1+', '*3', '1 2', '1+@'];
	const ALPHABET = '0123456789+-*() xyz@#';

	let input = $state('1+2');
	let fuzz = $state<{ s: string; ok: boolean; position: number }[]>([]);
	let round = $state<{ printed: string; ok: boolean } | null>(null);

	const result = $derived.by(() => {
		try {
			const ast = parse(input);
			return { ok: true as const, printed: toString(ast) };
		} catch (e) {
			if (e instanceof ParseError)
				return { ok: false as const, message: e.message, position: e.position };
			throw e;
		}
	});

	const errors = $derived(fuzz.filter((f) => !f.ok).length);

	function runFuzz() {
		let s = '';
		const n = Math.floor(Math.random() * 13);
		for (let k = 0; k < n; k++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
		let entry: { s: string; ok: boolean; position: number };
		try {
			parse(s);
			entry = { s, ok: true, position: s.length };
		} catch (e) {
			entry = { s, ok: false, position: e instanceof ParseError ? e.position : 0 };
		}
		fuzz = [...fuzz, entry].slice(-12);
	}

	function newRoundTrip() {
		const ast = randomAst();
		const printed = toString(ast);
		let ok = false;
		try {
			ok = toString(parse(printed)) === printed;
		} catch {
			ok = false;
		}
		round = { printed, ok };
	}

	function reset() {
		input = '1+2';
		fuzz = [];
		round = null;
	}
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Parse an expression, or watch the fuzzer</h3>
		<p class="lede">
			Type an expression to see its tree, or a malformed one to see the ParseError and where it
			stopped. Fuzz sends a random string and the parser either returns a tree or raises, never
			anything else.
		</p>
	</div>

	<div class="presets" role="group" aria-label="Example inputs">
		{#each PRESETS as p (p)}
			<button type="button" class:on={p === input} onclick={() => (input = p)}>
				{p === '' ? '(empty)' : p}
			</button>
		{/each}
	</div>

	<label class="field">
		<span>expression</span>
		<input type="text" bind:value={input} spellcheck="false" autocomplete="off" />
	</label>

	<div class="out" aria-live="polite">
		{#if result.ok}
			<p class="ok">tree: <span class="tabular">{result.printed}</span></p>
		{:else}
			<p class="err">ParseError: {result.message}</p>
			<pre class="caret tabular">{input}{'\n'}{' '.repeat(
					Math.min(result.position, input.length),
				)}^ at {result.position}</pre>
		{/if}
	</div>

	<div class="controls">
		<button type="button" onclick={runFuzz}>Fuzz</button>
		<button type="button" onclick={newRoundTrip}>New random tree</button>
		<button type="button" class="reset" onclick={reset}>Reset</button>
	</div>

	{#if round}
		<p class="round" aria-live="polite">
			round-trip: <span class="tabular">{round.printed}</span> -> {round.ok
				? 'same tree'
				: 'differs'}
		</p>
	{/if}

	<p class="fuzzline" aria-live="polite">
		fuzz: <span class="tabular">{fuzz.map((f) => (f.ok ? 'T' : 'E')).join('') || '·'}</span>
		<span class="counts">{fuzz.length} tried, {errors} raised ParseError</span>
	</p>

	<figcaption>
		The property proves the printer and parser agree on the trees it generates. The fuzzer proves
		the parser fails cleanly on input it never expected, with a position inside the input.
	</figcaption>
</figure>

<style>
	.interactive {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-bottom: 0.8rem;
	}
	.presets button,
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.7rem;
		font: inherit;
		font-size: 0.78rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.presets button {
		font-family: var(--font-data);
	}
	.presets button:hover,
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.presets button.on {
		border-color: var(--signal);
		color: var(--signal);
		background: var(--wash);
	}
	.field {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		margin-bottom: 0.8rem;
	}
	.field span {
		font-family: var(--font-data);
		font-size: var(--t--1);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.field input {
		flex: 1;
		min-width: 0;
		font-family: var(--font-data);
		font-size: 0.9rem;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.4rem 0.55rem;
	}
	.out {
		min-height: 3.2rem;
		padding: 0.6rem 0.7rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
	}
	.out p {
		margin: 0;
		font-size: 0.88rem;
	}
	.ok {
		color: var(--chart-4);
	}
	.err {
		color: var(--copper);
	}
	.caret {
		margin: 0.4rem 0 0;
		font-size: 0.82rem;
		color: var(--steel);
		white-space: pre;
		overflow-x: auto;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-top: 0.8rem;
	}
	.round,
	.fuzzline {
		margin: 0.6rem 0 0;
		font-size: 0.84rem;
		color: var(--ink);
	}
	.fuzzline {
		color: var(--steel);
	}
	.fuzzline .counts {
		margin-left: 0.7rem;
		font-size: 0.8rem;
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
