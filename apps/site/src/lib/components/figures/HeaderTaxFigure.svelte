<script lang="ts">
	/**
	 * The header tax on a small message, drawn as the byte split. Every payload
	 * rides inside a fixed header: 14 bytes of Ethernet, 20 of IP, and a transport
	 * header on top, 20 for TCP and 8 for UDP. Move the payload and watch the header
	 * go from almost all of the message to a thin edge, which is why a feed packs
	 * many messages into one packet.
	 */
	const ETH = 14;
	const IP = 20;
	const TCP = ETH + IP + 20; // 54 bytes
	const UDP = ETH + IP + 8; // 42 bytes

	let payload = $state(64);

	const rows = $derived([
		{ label: 'TCP', header: TCP, color: 'var(--copper)' },
		{ label: 'UDP', header: UDP, color: 'var(--copper)' },
	]);
	const share = (header: number) => header / (header + payload);
	const pct = (header: number) => share(header) * 100;

	// A fixed-width bar per row, split into header and payload by their byte counts.
	const W = 560;
	const PADL = 84;
	const PADR = 56;
	const BAR = 24;
	const plotW = W - PADL - PADR;
	const rowY = (row: number) => 14 + row * 40;

	const fmtBytes = (b: number) => (b >= 1000 ? `${(b / 1000).toFixed(1)} KB` : `${b} B`);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Headers are a tax on every small message</h3>
		<p class="lede">
			Share of a message that is header, against the payload size. The header is a fixed cost, so it
			dominates a small message and fades on a large one.
		</p>
	</div>

	<svg viewBox={`0 0 ${W} 100`} role="img" aria-label={`Header share of a ${fmtBytes(payload)} message, ${pct(TCP).toFixed(0)} percent for TCP and ${pct(UDP).toFixed(0)} percent for UDP`}>
		{#each rows as r, i (r.label)}
			<text class="row-label" x={PADL - 10} y={rowY(i) + BAR / 2 + 4} text-anchor="end">
				{r.label} +{r.header} B
			</text>
			<rect
				x={PADL}
				y={rowY(i)}
				width={share(r.header) * plotW}
				height={BAR}
				rx="3"
				fill={r.color}
			/>
			<rect
				x={PADL + share(r.header) * plotW}
				y={rowY(i)}
				width={(1 - share(r.header)) * plotW}
				height={BAR}
				rx="3"
				fill="var(--signal)"
			/>
			<text class="pct" x={W - PADR + 10} y={rowY(i) + BAR / 2 + 4}>
				{pct(r.header).toFixed(0)}% header
			</text>
		{/each}
	</svg>

	<label class="slider">
		<span class="eyebrow">payload</span>
		<input
			type="range"
			min="1"
			max="1500"
			step="1"
			value={payload}
			oninput={(e) => (payload = e.currentTarget.valueAsNumber)}
		/>
		<span class="val tabular">{fmtBytes(payload)}</span>
	</label>

	<div class="readout" aria-live="polite">
		<span>TCP</span><b class="tabular">{pct(TCP).toFixed(0)}%</b>
		<span class="op">·</span>
		<span>UDP</span><b class="tabular">{pct(UDP).toFixed(0)}%</b>
		<span class="op">·</span>
		<span>header per message</span><b class="tabular">54 B / 42 B</b>
	</div>

	<figcaption>
		A payload rides inside a 14-byte Ethernet header, a 20-byte IP header, and a transport header,
		so TCP adds 54 bytes and UDP adds 42 before a single byte of application data moves. A one-byte
		message is almost all header; a kilobyte message is a few percent. This is why a feed protocol
		packs many messages into one packet and pays the header tax once, not per message, and why UDP's
		smaller header is part of why a market data feed prefers it.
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
		max-width: 46rem;
		margin: 0.7rem auto 0;
	}
	.row-label {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.pct {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--steel);
	}
	.slider {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		margin: 0.5rem auto 0;
		max-width: 46rem;
	}
	.slider input {
		flex: 1;
		accent-color: var(--signal);
	}
	.slider .val {
		min-width: 5rem;
		text-align: right;
		font-size: 0.82rem;
	}
	.readout {
		display: flex;
		align-items: baseline;
		gap: 0.55rem;
		font-size: 0.82rem;
		color: var(--steel);
		flex-wrap: wrap;
		margin-top: 0.6rem;
	}
	.readout b {
		font-size: 1rem;
		color: var(--ink);
	}
	.op {
		color: var(--hairline-strong);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
