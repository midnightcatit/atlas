<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * The batching trade, as two numbers that move in opposite directions. An
	 * accelerator pays a fixed launch cost once per batch and a small per-item cost,
	 * so the launch is shared across the batch and the overhead each item carries
	 * falls as the batch grows. The launch and per-item costs are the lab's: five
	 * microseconds and fifty nanoseconds.
	 */
	const LAUNCH_US = 5.0;
	const PER_ITEM_US = 0.05;

	const inputs = [
		{ id: 'batch', label: 'batch size', min: 1, max: 256, step: 1, value: 64, unit: 'items' },
		{ id: 'items', label: 'items in the stream', min: 256, max: 16384, step: 256, value: 4096, unit: 'items' },
	];

	const batches = (items: number, batch: number) => (batch <= 0 ? 0 : Math.ceil(items / batch));
	const totalUs = (items: number, batch: number) => batches(items, batch) * LAUNCH_US + items * PER_ITEM_US;
	const throughput = (items: number, batch: number) => {
		const t = totalUs(items, batch);
		return t ? items / t : 0;
	};

	function readout(values: Record<string, number>) {
		const batch = values.batch ?? 1;
		const items = values.items ?? 4096;
		return [
			{ label: 'batches', value: String(batches(items, batch)) },
			{ label: 'total latency', value: `${totalUs(items, batch).toFixed(1)} us` },
			{ label: 'throughput', value: `${throughput(items, batch).toFixed(2)} items/us` },
			{ label: 'launch per item', value: `${(LAUNCH_US / batch).toFixed(3)} us` },
		];
	}

	// Geometry for the throughput curve, batch size on a log axis.
	const W = 560;
	const H = 220;
	const PADL = 52;
	const PADR = 16;
	const PADT = 14;
	const PADB = 30;
	const plotW = W - PADL - PADR;
	const plotH = H - PADT - PADB;
	const LO = Math.log10(1);
	const HI = Math.log10(256);
	const sx = (b: number) => PADL + ((Math.log10(b) - LO) / (HI - LO)) * plotW;
	const curveBatches = Array.from({ length: 65 }, (_, i) => Math.pow(10, LO + (i / 64) * (HI - LO)));

	function curvePath(items: number): string {
		const maxTp = throughput(items, 256);
		const sy = (tp: number) => PADT + plotH - (tp / maxTp) * plotH;
		return curveBatches
			.map((b, i) => {
				const tp = throughput(items, Math.max(1, Math.round(b)));
				return `${i ? 'L' : 'M'} ${sx(b).toFixed(1)} ${sy(tp).toFixed(1)}`;
			})
			.join(' ');
	}
	const xTicks = [1, 4, 16, 64, 256];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Batch size buys throughput</h3>
		<p class="lede">
			Set the batch size and the stream size. The launch is paid once per batch, so a larger batch
			carries less overhead per item and the throughput curve climbs and flattens.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const items = values.items ?? 4096}
			{@const batch = Math.max(1, values.batch ?? 1)}
			{@const maxTp = throughput(items, 256)}
			{@const sy = (tp: number) => PADT + plotH - (tp / maxTp) * plotH}
			<svg
				viewBox={`0 0 ${W} ${H}`}
				role="img"
				aria-label="Throughput in items per microsecond against batch size, with the current batch marked"
			>
				{#each xTicks as xt (xt)}
					<line x1={sx(xt)} y1={PADT} x2={sx(xt)} y2={PADT + plotH} stroke="var(--hairline)" stroke-width="0.6" />
					<text x={sx(xt)} y={H - PADB + 16} text-anchor="middle" class="tick">{xt}</text>
				{/each}
				<text x={PADL - 6} y={sy(maxTp) + 3} text-anchor="end" class="tick">{maxTp.toFixed(1)}</text>
				<text x={PADL - 6} y={sy(maxTp / 2) + 3} text-anchor="end" class="tick">{(maxTp / 2).toFixed(1)}</text>
				<text x={PADL - 6} y={sy(0)} text-anchor="end" class="tick">0</text>

				<path d={curvePath(items)} fill="none" stroke="var(--chart-3)" stroke-width="2" />

				<line x1={sx(batch)} y1={PADT} x2={sx(batch)} y2={PADT + plotH} stroke="var(--signal)" stroke-width="1.2" stroke-dasharray="3 3" />
				<circle cx={sx(batch)} cy={sy(throughput(items, batch))} r="4" fill="var(--signal)" stroke="var(--die)" stroke-width="1.5" />

				<text x={W - PADR} y={H - 4} text-anchor="end" class="axis">batch size</text>
				<text x={10} y={12} class="axis">items/us</text>
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		Latency and throughput move opposite ways. A batch of one pays the full five microsecond launch on
		every item, so throughput is low; a batch of 256 pays it once across the batch and the per-item
		overhead falls toward the per-item cost. This is the whole reason a GPU loses to a CPU on a single
		small message and wins on a large regular batch.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	.head h3 {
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
