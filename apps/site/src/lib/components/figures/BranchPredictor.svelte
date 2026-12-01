<script lang="ts">
	/**
	 * The two-bit saturating counter as a four-state machine. Feed outcomes and the
	 * state steps toward taken or not-taken and saturates at the ends. The top two
	 * states predict taken, the bottom two predict not-taken, so the counter has to
	 * be wrong twice in a row before it flips. Hand-drawn svg.
	 */
	type St = { id: string; bits: string; name: string; x: number };

	const STATES: St[] = [
		{ id: 'SNT', bits: '00', name: 'strongly not taken', x: 95 },
		{ id: 'WNT', bits: '01', name: 'weakly not taken', x: 235 },
		{ id: 'WT', bits: '10', name: 'weakly taken', x: 375 },
		{ id: 'ST', bits: '11', name: 'strongly taken', x: 515 },
	];
	const Y = 120;

	let counter = $state(1); // weakly not taken
	let trace = $state<boolean[]>([]);
	let misses = $state(0);

	const predictsTaken = $derived(counter >= 2);
	const currentId = $derived(STATES[counter]!.id);

	function feed(outcome: boolean) {
		const predicted = counter >= 2;
		if (predicted !== outcome) misses += 1;
		counter = outcome ? Math.min(3, counter + 1) : Math.max(0, counter - 1);
		trace = [...trace, outcome].slice(-28);
	}

	function reset() {
		counter = 1;
		trace = [];
		misses = 0;
	}
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>2-bit branch predictor</h3>
		</div>
		<div class="controls">
			<button type="button" onclick={() => feed(true)}>Taken</button>
			<button type="button" onclick={() => feed(false)}>Not taken</button>
			<button type="button" class="reset" onclick={reset}>Reset</button>
		</div>
	</div>

	<svg viewBox="0 0 610 240" role="img" aria-label="Four-state two-bit saturating branch predictor">
		<defs>
			<marker
				id="bp-arrow"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="6"
				markerHeight="6"
				orient="auto-start-reverse"
			>
				<path d="M0 0 L10 5 L0 10 z" fill="var(--steel)" />
			</marker>
		</defs>

		<!-- taken: step right -->
		{#each STATES.slice(0, 3) as s, i (s.id)}
			<line
				class="t"
				x1={s.x + 46}
				y1={Y}
				x2={STATES[i + 1]!.x - 46}
				y2={Y}
				marker-end="url(#bp-arrow)"
			/>
		{/each}
		<text class="tl" x="165" y={Y - 26}>taken</text>
		<text class="tl" x="305" y={Y - 26}>taken</text>
		<text class="tl" x="445" y={Y - 26}>taken</text>

		<!-- not taken: step left -->
		{#each STATES.slice(1) as s, i (s.id)}
			<line
				class="t"
				x1={s.x - 46}
				y1={Y}
				x2={STATES[i]!.x + 46}
				y2={Y}
				marker-end="url(#bp-arrow)"
			/>
		{/each}
		<text class="tl" x="165" y={Y + 44}>not taken</text>
		<text class="tl" x="305" y={Y + 44}>not taken</text>
		<text class="tl" x="445" y={Y + 44}>not taken</text>

		<!-- saturate at the ends: self loops -->
		<path class="t" d="M60 92 C 30 44 160 44 130 92" marker-end="url(#bp-arrow)" />
		<text class="tl" x="95" y="38">not taken</text>
		<path class="t" d="M480 92 C 450 44 580 44 550 92" marker-end="url(#bp-arrow)" />
		<text class="tl" x="515" y="38">taken</text>

		{#each STATES as s, i (s.id)}
			<g class="node" class:active={i === counter}>
				<circle class="scircle" cx={s.x} cy={Y} r="46" />
				<text class="sbits" x={s.x} y={Y - 6}>{s.bits}</text>
				<text class="sname" x={s.x} y={Y + 12}>{s.id}</text>
			</g>
		{/each}

		<!-- prediction band -->
		<line class="band" x1="49" y1="196" x2="331" y2="196" />
		<text class="bandlab" x="190" y="212">predicts not taken</text>
		<line class="band" x1="329" y1="196" x2="561" y2="196" />
		<text class="bandlab" x="445" y="212">predicts taken</text>
	</svg>

	<div class="readout">
		<span>State</span><b class="tabular">{currentId}</b>
		<span class="op">·</span>
		<span>Next prediction</span>
		<b class="tabular" class:on={predictsTaken}>{predictsTaken ? 'taken' : 'not taken'}</b>
		<span class="op">·</span>
		<span>Misses</span><b class="tabular" class:bad={misses > 0}>{misses}</b>
		<span class="op">·</span>
		<span>Outcomes</span>
		<b class="tabular trace">{trace.length ? trace.map((t) => (t ? 'T' : 'N')).join('') : '·'}</b>
	</div>
</div>

<style>
	.lab {
		padding: 1.2rem 1.3rem 1.4rem;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		margin-bottom: 0.4rem;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 46rem;
		margin: 0.2rem auto 0.6rem;
	}
	.t {
		fill: none;
		stroke: var(--steel);
		stroke-width: 1.4;
	}
	.tl {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.scircle {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.6;
		transition:
			fill 0.15s ease,
			stroke 0.15s ease;
	}
	.node.active .scircle {
		fill: var(--wash);
		stroke: var(--signal);
		stroke-width: 2.4;
	}
	.sbits {
		font-family: var(--font-data);
		font-size: 15px;
		fill: var(--copper);
		text-anchor: middle;
	}
	.sname {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.band {
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	.bandlab {
		font-family: var(--font-body);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.readout {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		font-size: 0.82rem;
		color: var(--steel);
		flex-wrap: wrap;
	}
	.readout b {
		font-size: 1rem;
		color: var(--ink);
	}
	.readout b.on {
		color: var(--signal);
	}
	.readout b.bad {
		color: var(--copper);
	}
	.readout .trace {
		letter-spacing: 0.06em;
	}
	.op {
		color: var(--hairline-strong);
	}
</style>
