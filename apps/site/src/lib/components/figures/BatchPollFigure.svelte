<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * Batch before you bypass. A poll-mode consumer drains the receive ring in
	 * batches, so the number of wake-ups is the burst divided by the batch, not the
	 * burst. One recv per message pays a crossing per message; one recv for a batch
	 * of 64 pays one crossing for the whole batch. The ring and the batch are the
	 * cheap half of the kernel-bypass argument, and they are available before any
	 * bypass at all.
	 */
	const inputs = [
		{ id: 'messages', label: 'messages in the burst', min: 100, max: 10000, step: 100, value: 1000 },
		{ id: 'batch', label: 'batch size', min: 1, max: 256, step: 1, value: 1 },
	];

	function passes(messages: number, batch: number): number {
		return Math.ceil(messages / Math.max(1, batch));
	}

	function readout(values: Record<string, number>) {
		const messages = values.messages ?? 1;
		const batch = Math.max(1, values.batch ?? 1);
		const p = passes(messages, batch);
		return [
			{ label: 'drain passes', value: `${p.toLocaleString()}` },
			{ label: 'crossings per message', value: `${(1 / batch).toFixed(3)}` },
			{ label: 'crossings saved', value: `${(messages - p).toLocaleString()}` },
		];
	}

	// A strip of packet cells, tinted by batch so the grouping is visible.
	const SHOWN = 60;
	const W = 520;
	const CELL = (W - 8) / SHOWN;
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Drain the ring in a batch, not one packet at a time</h3>
		<p class="lede">
			Set the burst and the batch size. The consumer wakes once per batch and takes every packet
			waiting, so a larger batch cuts the crossings per message without touching the kernel at all.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const messages = values.messages ?? 1}
			{@const batch = Math.max(1, values.batch ?? 1)}
			{@const shown = Math.min(messages, SHOWN)}
			<svg viewBox={`0 0 ${W} 46`} role="img" aria-label="A burst of packets grouped into drain batches">
				{#each Array.from({ length: shown }, (_, i) => i) as i (i)}
					<rect
						x={4 + i * CELL}
						y={10}
						width={Math.max(1, CELL - 1.5)}
						height={26}
						rx="2"
						fill={Math.floor(i / batch) % 2 === 0 ? 'var(--chart-1)' : 'var(--chart-2)'}
					/>
				{/each}
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		Each cell is a packet, tinted by the drain pass that collects it. At a batch of one every packet is
		its own wake-up; at a batch of 64 a single pass takes the whole group. The stack still runs, still
		copies, still checks, but it is entered once per batch instead of once per message. This is the
		first move in the module, and it recovers much of the stack's cost for a fraction of the work of a
		bypass path.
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
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
