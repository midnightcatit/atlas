<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * The cost of the carry, drawn. Ripple carry waits for a carry to travel through
	 * every stage, so its delay rises in a straight line with the width. Carry
	 * lookahead computes the carries in a tree, so its delay rises with the log of
	 * the width and buys the difference with area. A simple model, not a datasheet:
	 * 120 ps per ripple stage, and 300 ps plus 150 ps per level for lookahead.
	 */
	const points = Array.from({ length: 13 }, (_, i) => {
		const width = 4 * (i + 1);
		return {
			width,
			ripple: Number((width * 0.12).toFixed(2)),
			cla: Number((0.3 + Math.log2(width) * 0.15).toFixed(2)),
		};
	});
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Ripple carry grows in a line, lookahead in a log</h3>
		<p class="lede">Worst-case adder delay in nanoseconds, as the operands get wider.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="width"
			series={[
				{ key: 'ripple', label: 'Ripple carry', color: 'var(--chart-5)' },
				{ key: 'cla', label: 'Carry lookahead', color: 'var(--chart-2)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={210}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-5)"></i>Ripple carry</span>
		<span><i style="background: var(--chart-2)"></i>Carry lookahead</span>
	</div>
	<p class="axis-note tabular">x: operand width (bits) &nbsp; y: worst-case delay (ns)</p>
	<figcaption>
		Two circuits, one function, different curves. The gap is what area buys you, and it is the same
		area-for-depth trade that runs through the whole subject.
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
	.plot {
		margin-top: 0.6rem;
	}
	.legend {
		display: flex;
		gap: 1.2rem;
		margin-top: 0.5rem;
		font-size: 0.8rem;
		color: var(--steel);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.legend i {
		width: 0.8rem;
		height: 3px;
		border-radius: 2px;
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
