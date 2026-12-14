<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Typical latency of the query each store is built for, log10 microseconds. A
	 * cache is fastest, a key-value or an indexed point read is next, a join and a
	 * document read are more, a search query ranks over many documents, and a
	 * warehouse scan touches a lot of history by design. Typical and illustrative,
	 * not a datasheet.
	 */
	const rows = [
		{ name: 'cache hit', us: 100 },
		{ name: 'key-value get', us: 1000 },
		{ name: 'indexed point read', us: 1000 },
		{ name: 'document read', us: 2000 },
		{ name: 'relational join', us: 5000 },
		{ name: 'search query', us: 20_000 },
		{ name: 'warehouse scan', us: 1_000_000 },
	];
	const data = rows.map((r) => ({ name: r.name, v: Number(Math.log10(r.us).toFixed(2)) }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Each store is fast at its own question</h3>
		<p class="lede">Typical latency of the query a store is built for, log10 microseconds. Illustrative, not a datasheet.</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="v"
		series={[{ key: 'v', label: 'log10 µs', color: 'var(--chart-2)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 56, left: 40 }}
		height={250}
	/>
	<p class="axis-note tabular">y: log10 microseconds &nbsp; 1,000 µs is 1 ms, 1,000,000 µs is 1 s</p>

	<figcaption>
		The bars are not a ranking of stores, they are each store answering the question it was built for. A warehouse scan is
		slow per query and correct for the job, because it reads a lot on purpose and returns an aggregate, where a key-value get
		is fast because it touches one thing. The mistake is asking a store the wrong question: a free-text search on a relational
		table, or a single-row lookup on a warehouse, lands far off the bar that store is good at, which is the latency bug this
		module is about.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 40rem;
	}
	.axis-note {
		margin: 0.4rem 0 0;
		font-size: 0.7rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
