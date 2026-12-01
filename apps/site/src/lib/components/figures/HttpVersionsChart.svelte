<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * An illustrative time to fetch 100 small resources from one origin, by HTTP
	 * version. The shape is the lesson: HTTP/1.1 opens several connections and stalls
	 * when a line blocks, HTTP/2 multiplexes streams over one connection, and HTTP/3
	 * runs the streams over QUIC so a lost packet does not block the others. The
	 * numbers are illustrative, not a benchmark.
	 */
	const rows = [
		{ version: 'HTTP/1.1', ms: 100 },
		{ version: 'HTTP/2', ms: 42 },
		{ version: 'HTTP/3', ms: 34 },
	];
	const data = rows.map((r) => ({ ...r }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Same origin, three generations</h3>
		<p class="lede">
			Illustrative time to load 100 small resources over one connection pool. The gap is the shape,
			not a benchmark.
		</p>
	</div>

	<BarChart
		data={data}
		x="version"
		y="ms"
		series={[{ key: 'ms', label: 'illustrative load time (ms)', color: 'var(--chart-2)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 40 }}
		height={230}
	/>
	<p class="axis-note tabular">y: milliseconds &nbsp; illustrative, one origin</p>

	<figcaption>
		HTTP/1.1 carries one request at a time per connection, so a browser opens several connections and
		a slow response holds up the line behind it. HTTP/2 multiplexes many streams over one connection,
		which removes the need for many connections, but a lost TCP packet still stalls every stream on
		that connection. HTTP/3 moves the streams onto QUIC, where a loss blocks only the stream that lost
		it. The versions also keep the same methods, status codes, and semantics: the wire changed, the
		meaning did not.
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
