<script lang="ts">
	/**
	 * An order as a state machine. The states are the only shapes the order can be
	 * in, and the arrows are the only moves it can make. Cancel is missing from the
	 * filled state on purpose: a filled order cannot be canceled, and leaving that
	 * transition out is how the rule is enforced instead of tested for.
	 */
	type St = { id: string; x: number; y: number; kind: string };
	const states: St[] = [
		{ id: 'new', x: 80, y: 168, kind: 'start' },
		{ id: 'accepted', x: 250, y: 168, kind: 'live' },
		{ id: 'partial', x: 430, y: 92, kind: 'live' },
		{ id: 'filled', x: 430, y: 244, kind: 'final' },
		{ id: 'canceled', x: 600, y: 168, kind: 'final' },
	];
	const moves: { d: string; label: string; lx: number; ly: number }[] = [
		{ d: 'M140 168 L190 168', label: 'submit', lx: 165, ly: 158 },
		{ d: 'M310 160 L370 108', label: 'partial fill', lx: 340, ly: 122 },
		{ d: 'M310 176 L370 228', label: 'full fill', lx: 338, ly: 218 },
		{ d: 'M250 190 Q330 240 540 196', label: 'cancel', lx: 320, ly: 262 },
		{ d: 'M430 136 L430 200', label: 'rest fills', lx: 436, ly: 172 },
		{ d: 'M490 92 Q560 120 600 148', label: 'cancel rest', lx: 545, ly: 96 },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Make illegal states impossible to reach</h3>
		<p class="lede">The order lifecycle as states and legal moves. The diagram is the rule, not a comment about the rule.</p>
	</div>
	<svg
		viewBox="0 0 680 300"
		role="img"
		aria-label="An order state machine: new goes to accepted, accepted goes to partial, filled or canceled, partial goes to filled or canceled, and there is no move out of filled or canceled"
	>
		{#each moves as m (m.label)}
			<path class="move" d={m.d} marker-end="url(#m2m-arrow-fsm)" />
			<text class="mlbl" x={m.lx} y={m.ly} text-anchor="middle">{m.label}</text>
		{/each}
		{#each states as s (s.id)}
			<rect class="st {s.kind}" x={s.x - 60} y={s.y - 22} width="120" height="44" rx="9" />
			<text class="stlbl" x={s.x} y={s.y + 4} text-anchor="middle">{s.id}</text>
		{/each}
		<defs>
			<marker id="m2m-arrow-fsm" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--steel)" />
			</marker>
		</defs>
	</svg>
	<figcaption>
		A pile of boolean flags (`is_filled`, `is_canceled`, `is_partial`) can hold states that should not exist, like filled and canceled at once. Naming the states and the legal moves makes those combinations unrepresentable, so code cannot reach them and no test has to guard them.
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
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.st {
		fill: color-mix(in oklab, var(--signal) 12%, var(--die));
		stroke: var(--signal);
		stroke-width: 1.4;
	}
	.st.start {
		fill: color-mix(in oklab, var(--clock) 14%, var(--die));
		stroke: var(--clock);
	}
	.st.final {
		fill: color-mix(in oklab, var(--copper) 14%, var(--die));
		stroke: var(--copper);
	}
	.stlbl {
		font-family: var(--font-data);
		font-size: 11.5px;
		fill: var(--ink);
	}
	.move {
		fill: none;
		stroke: var(--steel);
		stroke-width: 1.4;
	}
	.mlbl {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
</style>
