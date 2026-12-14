<script lang="ts">
	/**
	 * A queue against a log. On the left, a work queue: a consumer takes a message
	 * and, once it acknowledges, the broker removes it, so the line drains to empty.
	 * On the right, an append-only log: the log keeps every message, and each group
	 * reads it at its own offset, so the data stays and readers are independent.
	 */
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Two shapes, one underneath</h3>
		<p class="lede">
			A queue removes a message when it is acknowledged. A log keeps it and lets every reader
			track its own position. A queue is a log with the removal built in.
		</p>
	</div>
	<svg viewBox="0 0 680 340" role="img" aria-label="A work queue that drains as messages are acknowledged, next to an append-only log that keeps every message with independent consumer offsets">
		<!-- Queue panel -->
		<rect class="panel" x="8" y="34" width="322" height="290" rx="10" />
		<text class="panel-title" x="24" y="60">Queue</text>
		<text class="panel-sub" x="24" y="78">take once, then remove</text>

		<rect class="producer" x="24" y="150" width="58" height="34" rx="6" />
		<text class="box-label" x="53" y="171" text-anchor="middle">producer</text>

		<line class="arrow" x1="82" y1="167" x2="112" y2="167" marker-end="url(#qa)" />
		<defs>
			<marker id="qa" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
				<path d="M0,0 L6,3 L0,6 Z" fill="var(--steel)" />
			</marker>
			<marker id="la" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
				<path d="M0,0 L6,3 L0,6 Z" fill="var(--steel)" />
			</marker>
		</defs>

		{#each [0, 1, 2, 3] as k (k)}
			<rect class="cell" class:gone={k < 2} x={118 + k * 34} y="150" width="30" height="34" rx="4" />
			{#if k >= 2}<text class="cell-tag" x={133 + k * 34} y="171" text-anchor="middle">m</text>{/if}
		{/each}
		<text class="note" x="186" y="205" text-anchor="middle">two already acked</text>

		<line class="arrow" x1="256" y1="167" x2="286" y2="167" marker-end="url(#qa)" />
		<rect class="consumer" x="288" y="150" width="34" height="34" rx="6" />
		<text class="box-label" x="305" y="171" text-anchor="middle">C</text>

		<!-- Log panel -->
		<rect class="panel" x="350" y="34" width="322" height="290" rx="10" />
		<text class="panel-title" x="366" y="60">Log</text>
		<text class="panel-sub" x="366" y="78">append only, retained</text>

		{#each [0, 1, 2, 3, 4, 5] as k (k)}
			<rect class="cell log" x={366 + k * 46} y="120" width="42" height="36" rx="4" />
			<text class="cell-tag" x={387 + k * 46} y="143" text-anchor="middle">{k}</text>
		{/each}
		<text class="axis" x="366" y="172">offset -></text>

		<rect class="group a" x="366" y="196" width="130" height="30" rx="15" />
		<text class="group-label" x="431" y="216" text-anchor="middle">group A, at 4</text>
		<line class="arrow" x1="431" y1="196" x2="549" y2="158" marker-end="url(#la)" />

		<rect class="group b" x="516" y="236" width="130" height="30" rx="15" />
		<text class="group-label" x="581" y="256" text-anchor="middle">group B, at 2</text>
		<line class="arrow" x1="581" y1="236" x2="489" y2="158" marker-end="url(#la)" />

		<text class="note" x="366" y="290">both groups read the same messages,</text>
		<text class="note" x="366" y="304">at their own pace</text>
	</svg>
	<figcaption>
		The queue on the left is empty when the work is done, which is what you want when a message is a
		task. The log on the right never loses a message to a reader, which is what you want when a
		message is a fact several services care about. Most "queue" products are the log with the removal
		bolted on, which is why a log with a consumer group behaves like a queue.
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
	.panel {
		fill: var(--sunken);
		stroke: var(--hairline);
	}
	.panel-title {
		font-family: var(--font-display);
		font-size: 15px;
		font-weight: 600;
		fill: var(--ink);
	}
	.panel-sub {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--steel);
	}
	.producer,
	.consumer {
		fill: color-mix(in oklab, var(--chart-2) 20%, var(--die));
		stroke: var(--chart-2);
		stroke-width: 1.4;
	}
	.consumer {
		fill: color-mix(in oklab, var(--signal) 20%, var(--die));
		stroke: var(--signal);
	}
	.box-label {
		font-family: var(--font-data);
		font-size: 9px;
		fill: var(--ink);
	}
	.cell {
		fill: color-mix(in oklab, var(--copper) 26%, var(--die));
		stroke: var(--copper);
		stroke-width: 1.2;
	}
	.cell.gone {
		fill: none;
		stroke: var(--hairline-strong);
		stroke-dasharray: 3 3;
	}
	.cell.log {
		fill: color-mix(in oklab, var(--chart-4) 26%, var(--die));
		stroke: var(--chart-4);
	}
	.cell-tag {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--ink);
	}
	.axis {
		font-family: var(--font-data);
		font-size: 9px;
		fill: var(--steel);
	}
	.note {
		font-family: var(--font-body);
		font-size: 10px;
		fill: var(--steel);
	}
	.group {
		stroke-width: 1.3;
	}
	.group.a {
		fill: color-mix(in oklab, var(--chart-1) 18%, var(--die));
		stroke: var(--chart-1);
	}
	.group.b {
		fill: color-mix(in oklab, var(--chart-3) 18%, var(--die));
		stroke: var(--chart-3);
	}
	.group-label {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--ink);
	}
	.arrow {
		stroke: var(--steel);
		stroke-width: 1.3;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
