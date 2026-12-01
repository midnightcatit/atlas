<script lang="ts">
	/**
	 * The TCP handshake as a timing diagram: two lifelines, client and server, and
	 * the three-way exchange that must complete before the first byte of data moves.
	 * The round trip is the floor, and a fresh connection per request pays it again
	 * every time.
	 */
	type Msg = { from: 'c' | 's'; y: number; label: string; note: string; dashed?: boolean };
	const CX = 150;
	const SX = 470;
	const msgs: Msg[] = [
		{ from: 'c', y: 78, label: 'SYN (seq = x)', note: 'client asks to open' },
		{ from: 's', y: 122, label: 'SYN, ACK (seq = y, ack = x+1)', note: 'server agrees' },
		{ from: 'c', y: 166, label: 'ACK', note: 'connection open' },
		{ from: 'c', y: 214, label: 'data', note: 'first byte can move now' },
		{ from: 's', y: 258, label: 'ACK of data', note: '' },
		{ from: 'c', y: 306, label: 'FIN', note: 'teardown', dashed: true },
		{ from: 's', y: 344, label: 'ACK, then FIN', note: '', dashed: true },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Three messages before the first byte of data</h3>
		<p class="lede">The TCP connection setup and teardown, as time flows down the page.</p>
	</div>
	<svg
		viewBox="0 0 620 400"
		role="img"
		aria-label="A TCP timing diagram: client and server exchange SYN, SYN-ACK and ACK, then data, then a FIN teardown"
	>
		<line class="life" x1={CX} y1="40" x2={CX} y2="384" />
		<line class="life" x1={SX} y1="40" x2={SX} y2="384" />
		<text class="actor" x={CX} y="30" text-anchor="middle">client</text>
		<text class="actor" x={SX} y="30" text-anchor="middle">server</text>

		{#each msgs as m (m.label)}
			{#if m.from === 'c'}
				<line class="msg {m.dashed ? 'tear' : ''}" x1={CX} y1={m.y} x2={SX} y2={m.y} marker-end="url(#m2m-arrow-tcp)" />
				<text class="mlabel" x={(CX + SX) / 2} y={m.y - 6} text-anchor="middle">{m.label}</text>
				{#if m.note}
					<text class="mnote" x={CX + 8} y={m.y + 14}>{m.note}</text>
				{/if}
			{:else}
				<line class="msg {m.dashed ? 'tear' : ''}" x1={SX} y1={m.y} x2={CX} y2={m.y} marker-end="url(#m2m-arrow-tcp-rev)" />
				<text class="mlabel" x={(CX + SX) / 2} y={m.y - 6} text-anchor="middle">{m.label}</text>
				{#if m.note}
					<text class="mnote" x={SX - 8} y={m.y + 14} text-anchor="end">{m.note}</text>
				{/if}
			{/if}
		{/each}

		<defs>
			<marker id="m2m-arrow-tcp" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--chart-2)" />
			</marker>
			<marker id="m2m-arrow-tcp-rev" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--chart-3)" />
			</marker>
		</defs>

		<text class="note" x={CX} y="392" text-anchor="middle">one round trip before data</text>
	</svg>
	<figcaption>
		The connection is a full round trip, and the client cannot send data until it completes. Keep-alive removes it from every request after the first, and the compound handshakes that send data with the first flight remove it entirely. The teardown is cheap by comparison and can be folded away.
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
		max-width: 40rem;
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.life {
		stroke: var(--hairline-strong);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	.actor {
		font-family: var(--font-display);
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink);
	}
	.msg {
		stroke: var(--chart-2);
		stroke-width: 1.5;
	}
	.msg.tear {
		stroke: var(--steel);
		stroke-dasharray: 5 4;
	}
	.mlabel {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.mnote {
		font-family: var(--font-body);
		font-size: 10px;
		fill: var(--steel);
	}
	.note {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--copper);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
</style>
