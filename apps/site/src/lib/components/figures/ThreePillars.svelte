<script lang="ts">
	/**
	 * The three signals, each with the question it answers. Metrics are cheap and
	 * broad, logs are detailed and expensive, traces are per-request and tie the other
	 * two together. An incident usually needs the one you did not collect.
	 */
	const signals = [
		{
			name: 'Metrics',
			q: 'Is it healthy?',
			detail: 'Numbers over time. Cheap to store, cheap to alert on.',
			like: 'the dials on the dashboard',
			cls: 'a',
		},
		{
			name: 'Logs',
			q: 'What exactly happened?',
			detail: 'One record per event, with context. Detailed and costly.',
			like: 'the diary',
			cls: 'b',
		},
		{
			name: 'Traces',
			q: 'Where did this request spend time?',
			detail: 'One request followed across every service. Ties the rest together.',
			like: 'the trip',
			cls: 'c',
		},
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Three signals, three questions</h3>
		<p class="lede">
			They overlap on purpose. Metrics narrow the search, traces point at the requests, logs
			explain the one you are looking at.
		</p>
	</div>
	<svg viewBox="0 0 660 250" role="img" aria-label="Three columns for metrics, logs, and traces, each with the question it answers and its shape">
		{#each signals as s, i (s.name)}
			{@const x = 10 + i * 216}
			<g transform={`translate(${x}, 10)`}>
				<rect class="card {s.cls}" x="0" y="0" width="200" height="230" rx="10" />
				<text class="name" x="18" y="34">{s.name}</text>
				<text class="liken" x="18" y="54">{s.like}</text>
				<line class="sep" x1="18" y1="68" x2="182" y2="68" />
				<text class="q" x="18" y="94">
					<tspan x="18" dy="0">{s.q.split(' ').slice(0, 2).join(' ')}</tspan>
					<tspan x="18" dy="16">{s.q.split(' ').slice(2).join(' ')}</tspan>
				</text>
				<foreignObject x="18" y="130" width="166" height="84">
					<div xmlns="http://www.w3.org/1999/xhtml" class="fo">{s.detail}</div>
				</foreignObject>
			</g>
		{/each}
	</svg>
	<figcaption>
		The order under pressure is metrics, then traces, then logs. Metrics say the error rate tripled
		and name the endpoint. Traces show the slow calls are all hitting one downstream service. Logs
		show the exact failure on one of those calls. Each step narrows the question, and skipping one
		means arriving at the next with less to go on.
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
	.card {
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
	}
	.card.a {
		fill: color-mix(in oklab, var(--chart-1) 16%, var(--die));
	}
	.card.b {
		fill: color-mix(in oklab, var(--copper) 16%, var(--die));
	}
	.card.c {
		fill: color-mix(in oklab, var(--chart-3) 16%, var(--die));
	}
	.name {
		font-family: var(--font-display);
		font-size: 15px;
		font-weight: 600;
		fill: var(--ink);
	}
	.liken {
		font-family: var(--font-body);
		font-size: 10.5px;
		fill: var(--steel);
	}
	.sep {
		stroke: var(--hairline);
		stroke-width: 1;
	}
	.q {
		font-family: var(--font-display);
		font-size: 12px;
		fill: var(--ink);
	}
	.fo {
		font-family: var(--font-body);
		font-size: 10.5px;
		line-height: 1.4;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
