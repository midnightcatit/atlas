<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * Store and forward against cut through as a sandbox: set the payload and the link
	 * rate and watch the two forwarding waits. Store and forward waits for the whole
	 * frame, because the checksum it verifies only exists at the end; cut through
	 * forwards after the six byte destination address, so it stays flat. A short
	 * payload is padded to the sixty four byte minimum.
	 */
	const HEADER = 14;
	const FCS = 4;
	const MIN_FRAME = 64;
	const CUT_BYTES = 6;

	const inputs = [
		{ id: 'payload', label: 'payload', min: 0, max: 1500, step: 1, value: 1500, unit: 'bytes' },
		{ id: 'rate', label: 'link rate', min: 10, max: 10000, step: 10, value: 1000, unit: 'Mbit/s' },
	];

	function frameBytes(payload: number): number {
		return Math.max(MIN_FRAME, payload + HEADER + FCS);
	}
	function airTimeNs(bytes: number, rateMbps: number): number {
		return (bytes * 8 * 1000) / rateMbps;
	}
	function fmtTime(ns: number): string {
		if (ns >= 1_000_000) return `${(ns / 1_000_000).toFixed(2)} ms`;
		if (ns >= 1000) return `${(ns / 1000).toFixed(2)} µs`;
		return `${ns.toFixed(1)} ns`;
	}

	function readout(values: Record<string, number>) {
		const payload = values.payload ?? 0;
		const rate = values.rate ?? 1;
		const frame = frameBytes(payload);
		return [
			{ label: 'frame on wire', value: `${frame} bytes` },
			{ label: 'store and forward', value: fmtTime(airTimeNs(frame, rate)) },
			{ label: 'cut through', value: fmtTime(airTimeNs(CUT_BYTES, rate)) },
		];
	}

	// Geometry for the bars the canvas draws, time on a log width axis.
	const W = 560;
	const H = 150;
	const PADL = 128;
	const PADR = 70;
	const plotW = W - PADL - PADR;
	const rowH = 26;
	const rowY = (i: number) => 26 + i * 44;
	const barW = (t: number, maxT: number) =>
		maxT <= 1 ? 2 : Math.max(2, (Math.log10(t) / Math.log10(maxT)) * plotW);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Forward the whole frame, or just the start</h3>
		<p class="lede">
			Set the payload and the link rate. A store-and-forward switch waits for the whole frame so it can
			verify the checksum, so its latency grows with frame size. A cut-through switch forwards after the
			destination address and stays nearly flat.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const payload = values.payload ?? 0}
			{@const rate = values.rate ?? 1}
			{@const frame = frameBytes(payload)}
			{@const store = airTimeNs(frame, rate)}
			{@const cut = airTimeNs(CUT_BYTES, rate)}
			{@const maxT = Math.max(store, cut, 1)}
			{@const bars = [
				{ label: 'store and forward', t: store, color: 'var(--chart-5)' },
				{ label: 'cut through', t: cut, color: 'var(--signal)' },
			]}
			<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Store and forward latency against cut through latency">
				{#each bars as bar, i (bar.label)}
					<text x={PADL - 10} y={rowY(i) + rowH / 2 + 4} text-anchor="end" class="cap">{bar.label}</text>
					<rect x={PADL} y={rowY(i)} width={barW(bar.t, maxT)} height={rowH} rx="3" fill={bar.color} opacity="0.85" />
					<text x={W - PADR + 6} y={rowY(i) + rowH / 2 + 4} class="cap">{fmtTime(bar.t)}</text>
				{/each}
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		The gap is the frame time. A big frame on a slow link is a bigger wait, which is why a
		store-and-forward switch on a loaded link is a latency a cut-through switch would not have. Cut
		through pays for it: it forwards a start that may turn out to be a corrupt frame, and the errors are
		left for the end. On a quiet local link both are nanoseconds, and on a busy one the queue behind them
		dominates either.
	</figcaption>
</figure>

<style>
	.schematic {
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
	.cap {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
