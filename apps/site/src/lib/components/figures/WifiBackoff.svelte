<script lang="ts">
	/**
	 * The CSMA/CA backoff as a stepper. Each round every station draws a random slot
	 * in the current contention window; the smallest slot wins unless two or more pick
	 * it, in which case they collide and the window doubles. The window resets on a
	 * clean win. It is the lab's contend and exponential backoff, drawn slot by slot,
	 * with the collision rate over the rounds you have run.
	 */
	const MAX_WINDOW = 64;

	/** A small seeded generator, so a run is repeatable and the reader can see it again. */
	function mulberry32(seed: number) {
		let a = seed >>> 0;
		return function () {
			a |= 0;
			a = (a + 0x6d2b79f5) | 0;
			let t = Math.imul(a ^ (a >>> 15), 1 | a);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	const SEED = 1234567;
	let rng = mulberry32(SEED);

	let stations = $state(6);
	let baseWindow = $state(16);
	let cw = $state(16);
	let round = $state(0);
	let collisions = $state(0);
	let picks = $state<number[]>([]);
	let minSlot = $state(-1);
	let result = $state<'win' | 'collision' | null>(null);

	const collisionRate = $derived(round ? (collisions / round) * 100 : 0);

	function apply() {
		const slots = Array.from({ length: stations }, () => Math.floor(rng() * cw));
		const smallest = Math.min(...slots);
		const count = slots.filter((s) => s === smallest).length;
		picks = slots;
		minSlot = smallest;
		round += 1;
		if (count > 1) {
			collisions += 1;
			result = 'collision';
			cw = Math.min(cw * 2, MAX_WINDOW);
		} else {
			result = 'win';
			cw = baseWindow;
		}
	}
	function reset() {
		rng = mulberry32(SEED);
		cw = baseWindow;
		round = 0;
		collisions = 0;
		picks = [];
		minSlot = -1;
		result = null;
	}
	function setStations(next: number) {
		if (Number.isNaN(next)) return;
		stations = Math.min(16, Math.max(2, Math.round(next)));
		reset();
	}
	function setWindow(next: number) {
		if (Number.isNaN(next)) return;
		baseWindow = Math.min(16, Math.max(2, Math.round(next)));
		reset();
	}

	// Geometry for the slot strip the figure draws.
	const W = 640;
	const H = 190;
	const PADX = 20;
	const plotW = W - 2 * PADX;
	const cellW = $derived(plotW / cw);
	const cellX = (slot: number) => PADX + slot * cellW;
	const dotX = (slot: number) => cellX(slot) + cellW / 2;
	function dotY(i: number): number {
		const before = picks.slice(0, i).filter((s) => s === picks[i]).length;
		return 56 + before * 16;
	}
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Backing off, round by round</h3>
		<p class="lede">
			Each round every station draws a random slot in the contention window. The smallest slot wins
			unless two or more stations pick it, in which case they collide and the window doubles, and the
			next round spreads the draws further apart. The window resets on a clean win.
		</p>
	</div>

	<div class="controls">
		<div class="control">
			<div class="control-head">
				<label for="wifi-stations">stations</label>
				<output for="wifi-stations" class="tabular">{stations}</output>
			</div>
			<div class="control-row">
				<input
					id="wifi-stations"
					class="range"
					type="range"
					min="2"
					max="16"
					step="1"
					value={stations}
					oninput={(e) => setStations(e.currentTarget.valueAsNumber)}
				/>
				<input
					class="number tabular"
					type="number"
					inputmode="numeric"
					min="2"
					max="16"
					step="1"
					value={stations}
					aria-label="stations value"
					oninput={(e) => setStations(e.currentTarget.valueAsNumber)}
				/>
			</div>
		</div>
		<div class="control">
			<div class="control-head">
				<label for="wifi-window">contention window at the start</label>
				<output for="wifi-window" class="tabular">{baseWindow} slots</output>
			</div>
			<div class="control-row">
				<input
					id="wifi-window"
					class="range"
					type="range"
					min="2"
					max="16"
					step="1"
					value={baseWindow}
					oninput={(e) => setWindow(e.currentTarget.valueAsNumber)}
				/>
				<input
					class="number tabular"
					type="number"
					inputmode="numeric"
					min="2"
					max="16"
					step="1"
					value={baseWindow}
					aria-label="contention window value"
					oninput={(e) => setWindow(e.currentTarget.valueAsNumber)}
				/>
			</div>
		</div>
	</div>

	<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The slot each station drew this round, with the winning slot marked">
		{#each Array.from({ length: cw }, (_, s) => s) as slot (slot)}
			<rect
				x={cellX(slot) + 0.5}
				y="34"
				width={Math.max(0, cellW - 1)}
				height="110"
				fill={slot === minSlot && picks.length ? 'color-mix(in oklab, var(--signal) 16%, var(--sunken))' : 'var(--sunken)'}
				stroke={slot === minSlot && picks.length ? 'var(--signal)' : 'var(--hairline)'}
				stroke-width={slot === minSlot && picks.length ? 1.4 : 0.6}
			/>
		{/each}
		<text x={PADX} y="26" class="cap">contention window: {cw} slots</text>
		{#each picks as slot, i (i)}
			<circle cx={dotX(slot)} cy={dotY(i)} r="4.5" fill="var(--copper)" stroke="var(--die)" stroke-width="1.2" />
		{/each}
	</svg>

	<div class="readout" aria-live="polite">
		<span>Round</span><b class="tabular">{round}</b>
		<span class="op">·</span>
		<span>Window now</span><b class="tabular">{cw}</b>
		<span class="op">·</span>
		<span>Collisions</span><b class="tabular">{collisions}</b>
		<span class="op">·</span>
		<span>Collision rate</span><b class="tabular">{collisionRate.toFixed(0)}%</b>
		<span class="op">·</span>
		<span>{result === 'collision' ? 'collision, window doubled' : result === 'win' ? 'clean win, window reset' : 'press Next round'}</span>
	</div>

	<div class="foot">
		<button type="button" onclick={apply}>Next round</button>
		<button type="button" class="reset" onclick={reset}>Reset</button>
	</div>

	<figcaption>
		The curve this draws is why the protocol bothers with exponential backoff. A fixed window saturates
		as soon as a handful of stations contend, so the window has to grow to spread the retries, and the
		growth costs time. Fairness and few collisions are paid for in delay that rises with load.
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
	.controls {
		display: grid;
		gap: 0.6rem;
		margin-bottom: 0.9rem;
	}
	.control-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.6rem;
		margin-bottom: 0.25rem;
	}
	.control-head label {
		font-family: var(--font-data);
		font-size: var(--t--1, 0.78rem);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.control-row {
		display: flex;
		align-items: center;
		gap: 0.7rem;
	}
	.range {
		flex: 1;
		min-width: 0;
		accent-color: var(--signal);
	}
	.number {
		width: 5.5rem;
		font: inherit;
		font-size: 0.85rem;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.3rem 0.4rem;
	}
	.range:focus-visible,
	.number:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 2px;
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
	.readout {
		display: flex;
		align-items: center;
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
	.foot {
		display: flex;
		gap: 0.4rem;
		margin-top: 0.7rem;
	}
	.foot button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.foot button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
