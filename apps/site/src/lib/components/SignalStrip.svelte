<script lang="ts">
	import { toBits, waveformPath } from '$lib/viz/waveform';

	/**
	 * The site's signature: a number drawn as a digital waveform, the way a logic
	 * analyser would show it. Each module is headed by its own id in binary, so the
	 * mark encodes something true about where you are in the spine.
	 */
	let {
		value,
		bits = 8,
		cell = 13,
		height = 26,
		color = 'var(--signal)',
		label = true,
	}: {
		value: number;
		bits?: number;
		cell?: number;
		height?: number;
		color?: string;
		label?: boolean;
	} = $props();

	const values = $derived(toBits(value, bits));
	const width = $derived(cell * bits);
	const path = $derived(
		waveformPath(values, { cell, high: 4, low: height - 4, edge: Math.min(3, cell * 0.22) }),
	);
	const binary = $derived(values.join(''));
</script>

<svg
	viewBox={`0 0 ${width + (label ? 76 : 0)} ${height}`}
	height={height}
	role="img"
	aria-label={`module ${value}, binary ${binary}`}
	class="signal"
>
	<line
		x1="0"
		y1={height / 2}
		x2={width}
		y2={height / 2}
		stroke="var(--hairline)"
		stroke-width="1"
		stroke-dasharray="1 3"
	/>
	<path d={path} fill="none" stroke={color} stroke-width="1.8" stroke-linejoin="round" />
	{#if label}
		<text x={width + 10} y={height / 2 + 4} class="bits">{binary}</text>
	{/if}
</svg>

<style>
	.signal {
		display: block;
		overflow: visible;
	}
	.bits {
		font-family: var(--font-data);
		font-size: 11px;
		letter-spacing: 0.16em;
		fill: var(--steel);
	}
</style>
