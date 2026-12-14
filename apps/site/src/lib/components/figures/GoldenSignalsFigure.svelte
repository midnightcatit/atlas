<script lang="ts">
	/**
	 * The four golden signals, drawn as a quadrant. Each is a question about the
	 * service from the user side: how slow, how much, how wrong, how full. Almost any
	 * incident shows up in one of them first, which is why a dashboard that shows
	 * these four is a better starting point than one per subsystem.
	 */
	const cells = [
		{
			name: 'Latency',
			q: 'How long do requests take?',
			detail: 'Watch the p99, not the mean. Separate the slow successes from the failures.',
			cls: 'a',
		},
		{
			name: 'Traffic',
			q: 'How much demand is there?',
			detail: 'Requests per second, by endpoint. A drop can mean a broken client as much as calm.',
			cls: 'b',
		},
		{
			name: 'Errors',
			q: 'How many requests fail?',
			detail: 'Explicit 5xx, and implicit ones: a 200 with the wrong answer is still an error.',
			cls: 'c',
		},
		{
			name: 'Saturation',
			q: 'How full is the tightest resource?',
			detail: 'The constrained one: CPU, memory, queue depth, connections. Full is where latency bends.',
			cls: 'd',
		},
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The four golden signals</h3>
		<p class="lede">
			Four questions, asked from the user side. A service that can answer them, with percentiles and
			not averages, can be debugged under pressure.
		</p>
	</div>
	<svg viewBox="0 0 660 330" role="img" aria-label="A two by two grid: latency, traffic, errors, and saturation, each with the question it answers">
		{#each cells as c, i (c.name)}
			{@const x = 10 + (i % 2) * 325}
			{@const y = 10 + Math.floor(i / 2) * 155}
			<g transform={`translate(${x}, ${y})`}>
				<rect class="card {c.cls}" x="0" y="0" width="305" height="140" rx="8" />
				<text class="name" x="18" y="34">{c.name}</text>
				<text class="q" x="18" y="60">{c.q}</text>
				<text class="detail" x="18" y="86">
					<tspan x="18" dy="0">{c.detail.length > 45 ? c.detail.slice(0, 45) : c.detail}</tspan>
					{#if c.detail.length > 45}
						<tspan x="18" dy="16">{c.detail.slice(45, 90)}</tspan>
					{/if}
					{#if c.detail.length > 90}
						<tspan x="18" dy="16">{c.detail.slice(90)}</tspan>
					{/if}
				</text>
			</g>
		{/each}
	</svg>
	<figcaption>
		The order matters under pressure. Latency and errors are what users feel; saturation is what will
		make them feel worse in a minute; traffic is the context that makes sense of the other three. A
		team that alerts on a saturated queue before it bends is doing capacity planning; a team that waits
		for the error spike is doing incident response.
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
		max-width: 42rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.6rem auto 0;
	}
	.card {
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
	}
	.card.a {
		fill: color-mix(in oklab, var(--chart-1) 18%, var(--die));
	}
	.card.b {
		fill: color-mix(in oklab, var(--chart-2) 18%, var(--die));
	}
	.card.c {
		fill: color-mix(in oklab, var(--copper) 20%, var(--die));
	}
	.card.d {
		fill: color-mix(in oklab, var(--chart-5) 18%, var(--die));
	}
	.name {
		font-family: var(--font-display);
		font-size: 15px;
		font-weight: 600;
		fill: var(--ink);
	}
	.q {
		font-family: var(--font-display);
		font-size: 11.5px;
		fill: var(--ink);
	}
	.detail {
		font-family: var(--font-body);
		font-size: 10.5px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
