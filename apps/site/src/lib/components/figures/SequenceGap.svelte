<script lang="ts">
	/**
	 * A sequence gap and its recovery, drawn as a track of sequence numbers. The
	 * stream arrives 1, 2, 3, 4, then 7, which is a gap at 5 and 6. The handler
	 * asks for a replay of the missing range, the replay fills 5 and 6, and the
	 * stream resumes. Until the gap is closed the book is stale, so the strategy
	 * must not trade on it.
	 */
	const seqs = Array.from({ length: 8 }, (_, i) => i + 1);
	const received = new Set([1, 2, 3, 4, 7, 8]);
	const gap = new Set([5, 6]);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>A gap is the only sign a multicast packet was lost</h3>
		<p class="lede">Sequence numbers arrive out of order by a gap, the handler requests the missing range, and the stream resumes.</p>
	</div>
	<svg
		viewBox="0 0 560 210"
		role="img"
		aria-label="A sequence of numbers where 1 to 4 and 7 to 8 arrived but 5 and 6 are missing, showing a replay request that fills the gap and the stream resuming"
	>
		<text class="panel" x="20" y="26">arrived on the wire</text>
		{#each seqs as s (s)}
			{@const x = 20 + (s - 1) * 64}
			<rect
				class:got={received.has(s)}
				class:missing={gap.has(s)}
				x={x}
				y="38"
				width="56"
				height="32"
				rx="3"
			/>
			<text class="cell" x={x + 28} y="59" text-anchor="middle">{s}</text>
		{/each}
		<text class="note bad" x="20" y="92">gap at 5 and 6: the last sequence was 4, the next arrived is 7.</text>

		<text class="panel" x="20" y="128">recovery</text>
		<line class="req" x1="308" y1="150" x2="150" y2="150" marker-end="url(#m2m-arrow-gap)" />
		<text class="req-lbl" x="315" y="154">replay request for 5-6</text>
		<line class="rep" x1="150" y1="176" x2="308" y2="176" marker-end="url(#m2m-arrow-gap2)" />
		<text class="rep-lbl" x="315" y="180">replay delivered, stream resumes at 9</text>

		<defs>
			<marker id="m2m-arrow-gap" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--copper)" />
			</marker>
			<marker id="m2m-arrow-gap2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--chart-4)" />
			</marker>
		</defs>
	</svg>
	<figcaption>
		The sequence number turns a silent packet loss into a detectable event. While the gap is open the book is behind the market; a strategy that trades on it is trading on stale data, so the handler either closes the gap by replay or rebuilds from a snapshot before it serves the next message.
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
		margin: 0.4rem 0 0;
	}
	rect {
		stroke-width: 1.4;
	}
	.got {
		fill: color-mix(in oklab, var(--chart-4) 24%, var(--die));
		stroke: var(--chart-4);
	}
	.missing {
		fill: color-mix(in oklab, var(--chart-7) 26%, var(--die));
		stroke: var(--chart-7);
		stroke-dasharray: 4 3;
	}
	.cell {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.panel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.note {
		font-family: var(--font-body);
		font-size: 11px;
	}
	.note.bad {
		fill: var(--chart-7);
	}
	.req {
		stroke: var(--copper);
		stroke-width: 1.6;
	}
	.rep {
		stroke: var(--chart-4);
		stroke-width: 1.6;
	}
	.req-lbl,
	.rep-lbl {
		font-family: var(--font-data);
		font-size: 10.5px;
	}
	.req-lbl {
		fill: var(--copper);
	}
	.rep-lbl {
		fill: var(--chart-4);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
