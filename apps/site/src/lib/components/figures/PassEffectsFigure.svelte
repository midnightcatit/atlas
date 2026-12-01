<script lang="ts">
	/**
	 * What an optimization pass does to a loop, drawn as the IR before and after.
	 * The call is inlined, the loop is unrolled, and the constant is folded, and the
	 * only thing that changed is the machine-level cost. The as-if rule is the
	 * promise that the observable result did not.
	 */
	const before = [
		'loop:',
		'  t = square(x[i])',
		'  acc = acc + t',
		'  i = i + 1',
		'  if i < 4 goto loop',
	];
	const after = [
		'acc += x[0] * x[0]',
		'acc += x[1] * x[1]',
		'acc += x[2] * x[2]',
		'acc += x[3] * x[3]',
		'# call removed, loop unrolled',
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The same program, after the optimizer</h3>
		<p class="lede">Inlining removes the call, unrolling removes the branches, and folding removes the arithmetic on constants.</p>
	</div>
	<svg viewBox="0 0 660 240" role="img" aria-label="A loop before optimization with a function call, and after optimization with the call inlined, the loop unrolled and constants folded">
		<text class="panel" x="30" y="34">before: source-shaped IR</text>
		<rect class="box" x="24" y="46" width="250" height="152" rx="6" />
		{#each before as line, i (line)}
			<text class="code" x="40" y={76 + i * 22}>{line}</text>
		{/each}

		<line class="arrow" x1="286" y1="122" x2="360" y2="122" marker-end="url(#m2m-arrow-pass)" />
		<text class="passlbl" x="323" y="112" text-anchor="middle">optimize</text>

		<text class="panel" x="378" y="34">after: straight-line IR</text>
		<rect class="box out" x="372" y="46" width="264" height="152" rx="6" />
		{#each after as line, i (line)}
			<text class="code" x="388" y={76 + i * 22}>{line}</text>
		{/each}

		<defs>
			<marker id="m2m-arrow-pass" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--copper)" />
			</marker>
		</defs>
	</svg>
	<figcaption>
		Four iterations become four multiplies and four adds with no branches, which is what the hardware executes fastest. The compiler is allowed to do this only because the result is unchanged. Give it an undefined behaviour or a hidden alias and it may keep the transformation while the result changes underneath.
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
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 44rem;
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.panel {
		font-family: var(--font-display);
		font-size: 11.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.box {
		fill: color-mix(in oklab, var(--chart-2) 8%, var(--die));
		stroke: var(--chart-2);
		stroke-width: 1.3;
	}
	.box.out {
		fill: color-mix(in oklab, var(--chart-4) 10%, var(--die));
		stroke: var(--chart-4);
	}
	.code {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.arrow {
		stroke: var(--copper);
		stroke-width: 1.6;
	}
	.passlbl {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--copper);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
</style>
