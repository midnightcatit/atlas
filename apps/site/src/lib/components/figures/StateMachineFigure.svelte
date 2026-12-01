<script lang="ts">
	/**
	 * The 101 sequence detector as an interactive state machine. Feeding a bit moves
	 * the machine along its transitions and lights the current state, so the diagram
	 * is not a picture of control but the control itself. Hand-drawn svg.
	 */
	type Transition = { state: string; out: number };

	// Key is "state|bit".
	const TRANSITIONS: Record<string, Transition> = {
		'S0|0': { state: 'S0', out: 0 },
		'S0|1': { state: 'S1', out: 0 },
		'S1|0': { state: 'S2', out: 0 },
		'S1|1': { state: 'S1', out: 0 },
		'S2|0': { state: 'S0', out: 0 },
		'S2|1': { state: 'S3', out: 1 },
		'S3|0': { state: 'S2', out: 0 },
		'S3|1': { state: 'S1', out: 0 },
	};

	const STATES = [
		{ id: 'S0', x: 80, y: 120, sub: 'nothing' },
		{ id: 'S1', x: 230, y: 120, sub: 'seen 1' },
		{ id: 'S2', x: 380, y: 120, sub: 'seen 10' },
		{ id: 'S3', x: 530, y: 120, sub: 'seen 101' },
	];

	let current = $state('S0');
	let trace = $state('');
	let lastOut = $state(0);

	function feed(bit: 0 | 1) {
		const t = TRANSITIONS[`${current}|${bit}`]!;
		trace = (trace + bit).slice(-24);
		lastOut = t.out;
		current = t.state;
	}

	function reset() {
		current = 'S0';
		trace = '';
		lastOut = 0;
	}
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>State machine: find 101</h3>
		</div>
		<div class="controls">
			<button type="button" onclick={() => feed(0)}>Feed 0</button>
			<button type="button" onclick={() => feed(1)}>Feed 1</button>
			<button type="button" class="reset" onclick={reset}>Reset</button>
		</div>
	</div>

	<svg viewBox="0 0 610 300" role="img" aria-label="State diagram for a 101 sequence detector">
		<defs>
			<marker
				id="m2m-arrow"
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

		<!-- forward transitions -->
		<line class="t" x1="118" y1="120" x2="190" y2="120" marker-end="url(#m2m-arrow)" />
		<text class="tl" x="154" y="108">1</text>
		<line class="t" x1="268" y1="120" x2="340" y2="120" marker-end="url(#m2m-arrow)" />
		<text class="tl" x="304" y="108">0</text>
		<line class="t" x1="418" y1="120" x2="490" y2="120" marker-end="url(#m2m-arrow)" />
		<text class="tl out" x="454" y="108">1 / out</text>

		<!-- self loops -->
		<path class="t" d="M64 90 C 40 46 120 46 96 90" marker-end="url(#m2m-arrow)" />
		<text class="tl" x="80" y="40">0</text>
		<path class="t" d="M214 90 C 190 46 270 46 246 90" marker-end="url(#m2m-arrow)" />
		<text class="tl" x="230" y="40">1</text>

		<!-- back transitions -->
		<path class="t" d="M380 158 C 300 244 160 244 80 158" marker-end="url(#m2m-arrow)" />
		<text class="tl" x="230" y="240">0</text>
		<path class="t" d="M530 158 C 500 214 410 214 380 158" marker-end="url(#m2m-arrow)" />
		<text class="tl" x="455" y="210">0</text>
		<path class="t" d="M530 158 C 430 286 280 286 230 158" marker-end="url(#m2m-arrow)" />
		<text class="tl" x="380" y="280">1</text>

		<!-- states -->
		{#each STATES as s (s.id)}
			<g class="node" class:active={s.id === current}>
				<circle class="scircle" cx={s.x} cy={s.y} r="38" />
				<text class="sname" x={s.x} y={s.y - 2}>{s.id}</text>
				<text class="ssub" x={s.x} y={s.y + 16}>{s.sub}</text>
			</g>
		{/each}
	</svg>

	<div class="readout">
		<span>Current</span><b class="tabular">{current}</b>
		<span class="op">·</span>
		<span>Last output</span><b class="tabular" class:on={lastOut === 1}>{lastOut}</b>
		<span class="op">·</span>
		<span>Input so far</span><b class="tabular trace">{trace || '·'}</b>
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
		margin-bottom: 0.6rem;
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
		margin: 0.4rem auto 0.8rem;
	}
	.t {
		fill: none;
		stroke: var(--steel);
		stroke-width: 1.5;
	}
	.tl {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.tl.out {
		fill: var(--copper);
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
	.sname {
		font-family: var(--font-data);
		font-size: 14px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.ssub {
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
	.readout .trace {
		letter-spacing: 0.06em;
	}
	.op {
		color: var(--hairline-strong);
	}
</style>
