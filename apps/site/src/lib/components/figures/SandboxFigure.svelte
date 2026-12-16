<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * The cache as a sandbox: set the cache capacity and the working set, and watch
	 * the hit rate and the average access time move. A simple model, one hit time and
	 * one miss time, but the shape it draws is the module's whole argument, that
	 * capacity decides how often the bet is won.
	 */
	const HIT_NS = 1;
	const MISS_NS = 100;

	const inputs = [
		{ id: 'capacity', label: 'cache capacity', min: 1, max: 1024, step: 1, value: 64, unit: 'KiB' },
		{
			id: 'workingSet',
			label: 'working set',
			min: 32,
			max: 2048,
			step: 32,
			value: 512,
			unit: 'KiB',
		},
	];

	function hitRate(capacity: number, workingSet: number): number {
		return Math.min(1, capacity / Math.max(1, workingSet));
	}

	function avgLatency(capacity: number, workingSet: number): number {
		const hr = hitRate(capacity, workingSet);
		return hr * HIT_NS + (1 - hr) * MISS_NS;
	}

	function readout(values: Record<string, number>) {
		const capacity = values.capacity ?? 0;
		const workingSet = values.workingSet ?? 1;
		const hr = hitRate(capacity, workingSet);
		return [
			{ label: 'hit rate', value: `${Math.round(hr * 100)}%` },
			{ label: 'average access', value: `${avgLatency(capacity, workingSet).toFixed(1)} ns` },
		];
	}

	// Geometry for the curve the canvas draws, capacity on a log axis.
	const W = 560;
	const H = 220;
	const PADL = 46;
	const PADR = 14;
	const PADT = 14;
	const PADB = 30;
	const plotW = W - PADL - PADR;
	const plotH = H - PADT - PADB;
	const LO = Math.log10(1);
	const HI = Math.log10(1024);
	const sx = (capacity: number) => PADL + ((Math.log10(capacity) - LO) / (HI - LO)) * plotW;
	const sy = (ns: number) => PADT + plotH - (ns / MISS_NS) * plotH;
	const caps = Array.from({ length: 97 }, (_, i) => Math.pow(10, LO + (i / 96) * (HI - LO)));
	const curvePath = (workingSet: number) =>
		caps
			.map(
				(c, i) =>
					`${i ? 'L' : 'M'} ${sx(c).toFixed(1)} ${sy(avgLatency(c, workingSet)).toFixed(1)}`,
			)
			.join(' ');

	const xTicks = [1, 4, 16, 64, 256, 1024];
	const yTicks = [0, 25, 50, 75, 100];
	const fmtK = (n: number) => (n >= 1024 ? '1 MiB' : `${n} KiB`);
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Cache hit latency against capacity</h3>
		<p class="lede">
			Set the cache capacity and the size of the working set. A larger cache wins the bet more often,
			and the average access time falls toward the hit.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const ws = values.workingSet ?? 1}
			{@const cap = values.capacity ?? 1}
			<svg
				viewBox={`0 0 ${W} ${H}`}
				role="img"
				aria-label="Average access latency against cache capacity for the current working set"
			>
				{#each yTicks as yt (yt)}
					<line x1={PADL} y1={sy(yt)} x2={W - PADR} y2={sy(yt)} stroke="var(--hairline)" stroke-width="0.6" />
					<text x={PADL - 6} y={sy(yt) + 3} text-anchor="end" class="tick">{yt}</text>
				{/each}
				{#each xTicks as xt (xt)}
					<line x1={sx(xt)} y1={PADT} x2={sx(xt)} y2={PADT + plotH} stroke="var(--hairline)" stroke-width="0.6" />
					<text x={sx(xt)} y={H - PADB + 16} text-anchor="middle" class="tick">{fmtK(xt)}</text>
				{/each}

				<path d={curvePath(ws)} fill="none" stroke="var(--chart-3)" stroke-width="2" />

				<line
					x1={sx(cap)}
					y1={PADT}
					x2={sx(cap)}
					y2={PADT + plotH}
					stroke="var(--signal)"
					stroke-width="1.2"
					stroke-dasharray="3 3"
				/>
				<circle
					cx={sx(cap)}
					cy={sy(avgLatency(cap, ws))}
					r="4"
					fill="var(--signal)"
					stroke="var(--die)"
					stroke-width="1.5"
				/>

				<text x={W - PADR} y={H - 4} text-anchor="end" class="axis">cache capacity</text>
				<text x={10} y={12} class="axis">average access (ns)</text>
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		While the working set fits the cache, the average access sits close to the hit time; the moment it
		spills out, the average climbs toward the miss. Capacity is the lever, and the working set is what
		it is really measured against.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.tick,
	.axis {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
