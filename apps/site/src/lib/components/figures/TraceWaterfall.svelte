<script lang="ts">
	/**
	 * One trace as a waterfall. The root span is the whole request; the children are
	 * the services and calls inside it, drawn along a shared time axis. The width of a
	 * bar is the span's duration, and a nested bar is a child span. The eye finds the
	 * long bar, which is where the time went, fast.
	 */
	// Each span: label, start (ms), duration (ms), depth.
	const total = 320;
	const spans = [
		{ label: 'GET /checkout', start: 0, dur: 318, depth: 0, cls: 'root' },
		{ label: 'auth', start: 12, dur: 14, depth: 1, cls: 'svc' },
		{ label: 'cart service', start: 30, dur: 250, depth: 1, cls: 'svc' },
		{ label: 'redis GET cart', start: 40, dur: 6, depth: 2, cls: 'io' },
		{ label: 'pricing service', start: 52, dur: 210, depth: 2, cls: 'svc' },
		{ label: 'postgres query', start: 70, dur: 180, depth: 3, cls: 'io' },
		{ label: 'postgres query (retry)', start: 250, dur: 20, depth: 3, cls: 'io' },
		{ label: 'emit event', start: 296, dur: 16, depth: 1, cls: 'svc' },
	];
	const x0 = 150;
	const plotW = 480;
	const rowH = 26;
	const inner = plotW / total;
	const sx = (ms: number) => x0 + ms * inner;
	const sw = (ms: number) => Math.max(2, ms * inner);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Where the time went</h3>
		<p class="lede">
			A trace for one checkout request. Bar width is duration; nested bars are child spans. The
			one long bar under pricing is the answer the trace gives you in a second.
		</p>
	</div>
	<svg viewBox="0 0 660 250" role="img" aria-label="A request trace as a waterfall: the request span contains auth, cart, and event spans, and the cart span contains a slow pricing call that contains a Postgres query">
		{#each [0, 100, 200, 300] as t (t)}
			<line class="grid" x1={sx(t)} y1="14" x2={sx(t)} y2="240" />
			<text class="tick" x={sx(t)} y="14" text-anchor="middle">{t} ms</text>
		{/each}
		{#each spans as s, i (s.label)}
			{@const y = 30 + i * rowH}
			<text class="span-label" x="12" y={y + 12} class:deep={s.depth > 0}>{s.label}</text>
			<rect class="bar {s.cls}" x={sx(s.start)} y={y} width={sw(s.dur)} height="16" rx="3" />
			{#if s.dur > 60}
				<text class="dur" x={sx(s.start) + 6} y={y + 12}>{s.dur} ms</text>
			{/if}
		{/each}
		<line class="cursor" x1={sx(250)} y1="14" x2={sx(250)} y2="240" />
		<text class="cursor-t" x={sx(250) + 4} y="236">retry after timeout</text>
	</svg>
	<figcaption>
		The whole request is 318 milliseconds. Two hundred and ten of them are the pricing service, and
		one hundred and eighty of those are a single Postgres query that timed out once and was retried.
		Without the trace you would be reading three services' logs and guessing. This is why the
		propagation header, the piece that lets one service's span name its parent, is the part of
		tracing that matters most.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.8rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.6rem auto 0;
	}
	.grid {
		stroke: var(--hairline);
		stroke-width: 1;
	}
	.tick {
		font-family: var(--font-data);
		font-size: 9px;
		fill: var(--steel);
	}
	.span-label {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--ink);
	}
	.span-label.deep {
		fill: var(--steel);
	}
	.bar {
		stroke-width: 1;
	}
	.bar.root {
		fill: color-mix(in oklab, var(--chart-2) 28%, var(--die));
		stroke: var(--chart-2);
	}
	.bar.svc {
		fill: color-mix(in oklab, var(--signal) 26%, var(--die));
		stroke: var(--signal);
	}
	.bar.io {
		fill: color-mix(in oklab, var(--copper) 30%, var(--die));
		stroke: var(--copper);
	}
	.dur {
		font-family: var(--font-data);
		font-size: 8.5px;
		fill: var(--ink);
	}
	.cursor {
		stroke: var(--chart-7);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	.cursor-t {
		font-family: var(--font-body);
		font-size: 8.5px;
		fill: var(--chart-7);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
