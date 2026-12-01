<script lang="ts">
	import { formatDuration, type Journey } from '@m2m/curriculum';

	/**
	 * Where the time goes. A horizontal bar per step, on a log scale, because the
	 * range runs from a fifth of a microsecond on the trading hot path to a hundred
	 * and fifty milliseconds in a model's prefill. The dominant bar is the lesson.
	 */
	let { journey }: { journey: Journey } = $props();

	const scale = $derived.by(() => {
		const us = journey.steps.map((s) => s.us);
		return { lo: Math.log10(Math.min(...us)), hi: Math.log10(Math.max(...us)) };
	});
	const widthFor = (v: number) => {
		const { lo, hi } = scale;
		const f = hi === lo ? 1 : (Math.log10(v) - lo) / (hi - lo);
		return 4 + f * 96;
	};

	const KIND_VAR: Record<string, string> = {
		net: 'var(--chart-2)',
		edge: 'var(--chart-1)',
		compute: 'var(--chart-3)',
		cache: 'var(--chart-4)',
		db: 'var(--chart-5)',
		queue: 'var(--chart-6)',
		store: 'var(--chart-7)',
		render: 'var(--chart-8)',
		gpu: 'var(--copper)',
	};
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Where the time goes</p>
		<h3>{journey.title}</h3>
		<p class="lede">Illustrative latency per step, on a log scale so the whole range fits.</p>
	</div>
	<svg
		viewBox={`0 0 480 ${journey.steps.length * 30 + 10}`}
		role="img"
		aria-label={`Latency per step for ${journey.title}: ${journey.steps.map((s) => `${s.actor} ${formatDuration(s.us)}`).join(', ')}`}
	>
		{#each journey.steps as s, i (i)}
			{@const y = 8 + i * 30}
			<text class="lab" x="0" y={y + 13}>{s.actor}</text>
			<rect class="track" x="120" y={y} width="300" height="16" rx="3" />
			<rect
				x="120"
				y={y}
				width={(widthFor(s.us) / 100) * 300}
				height="16"
				rx="3"
				style={`fill: ${KIND_VAR[s.kind] ?? 'var(--steel)'}`}
			/>
			<text class="val tabular" x="432" y={y + 13}>{formatDuration(s.us)}</text>
		{/each}
	</svg>
	<figcaption>
		The longest bar is where to look first. On the SaaS path it is DNS and the database, on the
		quant path the exchange round trip, on the model the GPU itself.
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
		font-size: 1rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.85rem;
		color: var(--steel);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 38rem;
		margin-top: 0.6rem;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.lab {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.track {
		fill: var(--sunken);
	}
	.val {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
</style>
