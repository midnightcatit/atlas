<script lang="ts">
	/**
	 * The measurement loop, drawn as a timing waveform. A program reads a clock,
	 * runs the work, and reads the clock again; the reported duration is the gap
	 * between the two reads, which includes the cost of the reads themselves. The
	 * figure makes that overhead visible so it is not forgotten: the ruler is part
	 * of what you measured.
	 */
	const t0 = 90;
	const tStart = 150;
	const tEnd = 470;
	const t1 = 530;
	const baseline = 96;
	const high = 38;
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Two reads, one gap, and the overhead in between</h3>
		<p class="lede">A timestamp read before the work and after it, with the reading cost inside the measured span.</p>
	</div>
	<svg
		viewBox="0 0 620 150"
		role="img"
		aria-label="A timeline showing a clock read at t0, the measured work, and a clock read at t1, with the reading overhead labelled at each end"
	>
		<line class="axis" x1="30" y1={baseline} x2="590" y2={baseline} />
		<line class="tick" x1={t0} y1={baseline - 5} x2={t0} y2={baseline + 5} />
		<line class="tick" x1={tStart} y1={baseline - 5} x2={tStart} y2={baseline + 5} />
		<line class="tick" x1={tEnd} y1={baseline - 5} x2={tEnd} y2={baseline + 5} />
		<line class="tick" x1={t1} y1={baseline - 5} x2={t1} y2={baseline + 5} />

		<rect class="read" x={t0} y={high} width={tStart - t0} height={baseline - high} rx="3" />
		<rect class="work" x={tStart} y={high} width={tEnd - tStart} height={baseline - high} rx="3" />
		<rect class="read" x={tEnd} y={high} width={t1 - tEnd} height={baseline - high} rx="3" />

		<text class="lbl" x={(t0 + tStart) / 2} y={high - 8} text-anchor="middle">read t0</text>
		<text class="lbl work-lbl" x={(tStart + tEnd) / 2} y={high - 8} text-anchor="middle">the work</text>
		<text class="lbl" x={(tEnd + t1) / 2} y={high - 8} text-anchor="middle">read t1</text>

		<text class="mark" x="30" y="126">t0 and t1 are clock reads a few tens of nanoseconds apart from the work;</text>
		<text class="mark" x="30" y="142">the reported duration is t1 minus t0, overhead included.</text>
	</svg>
	<figcaption>
		The gap you report is the gap between the two reads, so the cost of reading the clock sits inside every sample. In a tight loop that overhead is a measurable fraction of the number, which is why the lab measures and reports it rather than pretending it is zero.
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
		max-width: 40rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.4rem 0 0;
	}
	.axis {
		stroke: var(--hairline-strong);
		stroke-width: 1.4;
	}
	.tick {
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	.read {
		fill: color-mix(in oklab, var(--copper) 24%, var(--die));
		stroke: var(--copper);
		stroke-width: 1.2;
	}
	.work {
		fill: color-mix(in oklab, var(--chart-2) 20%, var(--die));
		stroke: var(--chart-2);
		stroke-width: 1.4;
	}
	.lbl {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.work-lbl {
		fill: var(--chart-2);
	}
	.mark {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
