<script lang="ts">
	import { waveformPath } from '$lib/viz/waveform';

	/**
	 * A stack of digital signals drawn over discrete time steps, one row each,
	 * with a shared time grid. This is the shape of an oscilloscope or a logic
	 * analyser trace, and it is how the site shows anything that happens in a
	 * clocked sequence.
	 */
	export interface Wave {
		name: string;
		values: number[];
		color: string;
	}

	let {
		waves,
		cell = 24,
		rowHeight = 32,
		labelWidth = 58,
	}: {
		waves: Wave[];
		cell?: number;
		rowHeight?: number;
		labelWidth?: number;
	} = $props();

	const steps = $derived(Math.max(1, ...waves.map((w) => w.values.length)));
	// Keep a wide aspect even with a short trace, so the diagram does not scale
	// into a very tall column when it is stretched to the container width.
	const plotWidth = $derived(Math.max(steps * cell, 520));
	const width = $derived(labelWidth + plotWidth + 6);
	const height = $derived(waves.length * rowHeight + 6);
	const ticks = $derived(Array.from({ length: Math.ceil(plotWidth / cell) + 1 }, (_, i) => i));
</script>

<svg
	viewBox={`0 0 ${width} ${height}`}
	class="timing"
	role="img"
	aria-label={`Timing diagram of ${waves.map((w) => w.name).join(', ')} across ${steps} steps`}
>
	{#each ticks as t (t)}
		<line
			x1={labelWidth + t * cell}
			y1="0"
			x2={labelWidth + t * cell}
			y2={waves.length * rowHeight}
			stroke="var(--hairline)"
			stroke-width="0.6"
		/>
	{/each}

	{#each waves as w, i (w.name)}
		{@const baseline = i * rowHeight + rowHeight / 2}
		<line
			x1={labelWidth}
			y1={baseline}
			x2={labelWidth + plotWidth}
			y2={baseline}
			stroke="var(--hairline)"
			stroke-width="1"
			stroke-dasharray="1 3"
		/>
		<text x="0" y={baseline + 4} class="name" style={`fill: ${w.color}`}>{w.name}</text>
		<g transform={`translate(${labelWidth}, ${i * rowHeight + 6})`}>
			<path
				d={waveformPath(w.values, {
					cell,
					high: 3,
					low: rowHeight - 12,
					edge: Math.min(4, cell * 0.24),
				})}
				fill="none"
				stroke={w.color}
				stroke-width="1.9"
				stroke-linejoin="round"
			/>
		</g>
	{/each}
</svg>

<style>
	.timing {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.name {
		font-family: var(--font-data);
		font-size: 11px;
		letter-spacing: 0.04em;
	}
</style>
