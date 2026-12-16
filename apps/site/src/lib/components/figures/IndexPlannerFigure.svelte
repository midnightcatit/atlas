<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * A tiny planner. Set the table size and how many rows match the filter, and
	 * watch the plan choice flip. A sequential scan reads every row, one comparison
	 * each. A sorted index binary-searches to the first match and walks the equal
	 * keys, a handful of comparisons plus the matches. The rule is the lab's: the
	 * index wins only while the match is a small fraction of the table.
	 */
	const inputs = [
		{ id: 'rows', label: 'table rows', min: 10, max: 100000, step: 10, value: 1000, unit: '' },
		{ id: 'matches', label: 'rows matching', min: 1, max: 1000, step: 1, value: 7, unit: '' },
	];

	const scanComparisons = (rows: number) => rows;
	const indexComparisons = (rows: number, matches: number) =>
		Math.ceil(Math.log2(Math.max(1, rows))) + matches + 1;
	const indexHelps = (rows: number, matches: number) => matches * 4 < rows;

	function readout(values: Record<string, number>) {
		const rows = values.rows ?? 1;
		const matches = values.matches ?? 1;
		const scan = scanComparisons(rows);
		const idx = indexComparisons(rows, matches);
		return [
			{ label: 'plan', value: indexHelps(rows, matches) ? 'index scan' : 'sequential scan' },
			{ label: 'scan compares', value: String(scan) },
			{ label: 'index compares', value: String(idx) },
			{ label: 'selectivity', value: `${((matches / rows) * 100).toFixed(1)}%` },
		];
	}

	const W = 560;
	const H = 96;
	const PADL = 96;
	const BARW = W - PADL - 60;
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Index or scan, from the estimate</h3>
		<p class="lede">
			Set the table size and the rows the filter matches. The planner picks the index while the
			match is selective and a sequential scan once it is not, because reading most of the table at
			random loses to reading all of it in order.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const rows = values.rows ?? 1}
			{@const matches = values.matches ?? 1}
			{@const scan = scanComparisons(rows)}
			{@const idx = indexComparisons(rows, matches)}
			{@const max = Math.max(scan, idx)}
			{@const idxChosen = indexHelps(rows, matches)}
			<svg
				viewBox={`0 0 ${W} ${H}`}
				role="img"
				aria-label="Comparisons for a sequential scan and for an index lookup"
			>
				<text class="lbl" x="0" y="30">sequential scan</text>
				<rect class="track" x={PADL} y="18" width={BARW} height="16" rx="4" />
				<rect
					class:chosen={!idxChosen}
					class="bar scan"
					x={PADL}
					y="18"
					width={(scan / max) * BARW}
					height="16"
					rx="4"
				/>
				<text class="val" x={PADL + (scan / max) * BARW + 6} y="30">{scan}</text>

				<text class="lbl" x="0" y="70">index lookup</text>
				<rect class="track" x={PADL} y="58" width={BARW} height="16" rx="4" />
				<rect
					class:chosen={idxChosen}
					class="bar idx"
					x={PADL}
					y="58"
					width={(idx / max) * BARW}
					height="16"
					rx="4"
				/>
				<text class="val" x={PADL + (idx / max) * BARW + 6} y="70">{idx}</text>
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		The same query text can run as either plan; only the cost estimate decides. That is why the
		plan, read with EXPLAIN ANALYZE, is what you tune, and why a query that is fast with a tight
		filter gets slow when the filter is loosened.
	</figcaption>
</figure>

<style>
	.interactive {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.lbl {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.track {
		fill: var(--sunken);
	}
	.bar {
		opacity: 0.5;
	}
	.bar.scan {
		fill: var(--chart-5);
	}
	.bar.idx {
		fill: var(--chart-4);
	}
	.bar.chosen {
		opacity: 1;
	}
	.val {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
