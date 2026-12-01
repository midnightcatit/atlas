<script lang="ts">
	/**
	 * A set-associative cache you configure and run an address stream through. The
	 * model is the real one: the address is split into a tag, an index that picks a
	 * set, and an offset; a set holds up to N lines; a full set evicts the line it
	 * has gone longest without touching. Change the ways and the same stream tells
	 * a different story, which is the point of the figure.
	 */
	type Step = { addr: number; set: number; tag: number; hit: boolean };
	type Trace = { id: string; label: string; note: string; build: (line: number, sets: number) => number[] };

	const SIZES = [64, 128, 256, 512, 1024];
	const LINES = [16, 32, 64];
	const WAYS = [1, 2, 4, 8];

	const TRACES: Trace[] = [
		{
			id: 'thrash',
			label: 'Two tags, one set',
			note: 'Two addresses that share an index, alternating. Direct-mapped thrashes; wide enough absorbs it.',
			build: (line, sets) => Array.from({ length: 24 }, (_, i) => (i % 2) * sets * line),
		},
		{
			id: 'seq',
			label: 'Sequential',
			note: 'Two reads per line, walking forward. The first misses, the second hits on the same line.',
			build: (line) => Array.from({ length: 24 }, (_, i) => (i >> 1) * line + (i & 1) * 4),
		},
		{
			id: 'loop',
			label: 'Loop over four lines',
			note: 'A tight loop over four lines. It fits once the cache holds four lines, and stalls until then.',
			build: (line) => Array.from({ length: 24 }, (_, i) => (i % 4) * line),
		},
		{
			id: 'stride',
			label: 'Stride by two lines',
			note: 'Skipping every other line. Each access lands in a fresh line, so there is little to reuse.',
			build: (line) => Array.from({ length: 24 }, (_, i) => i * 2 * line),
		},
	];

	let size = $state(256);
	let line = $state(64);
	let ways = $state(1);
	let traceId = $state('thrash');

	const wayOptions = $derived(WAYS.filter((w) => size % (line * w) === 0));

	// Keep the chosen associativity valid for the chosen size and line.
	$effect(() => {
		if (!wayOptions.includes(ways)) ways = wayOptions[0] ?? 1;
	});

	const sets = $derived(Math.max(1, Math.floor(size / (line * ways))));
	const trace = $derived(TRACES.find((t) => t.id === traceId) ?? TRACES[0]!);
	const addrs = $derived(trace.build(line, sets));

	/** Run the stream through the cache and return a step per access. */
	const run = $derived.by(() => {
		const cache: { tag: number; used: number }[][] = Array.from({ length: sets }, () => []);
		const steps: Step[] = [];
		let hits = 0;
		addrs.forEach((addr, t) => {
			const block = Math.floor(addr / line);
			const set = block % sets;
			const tag = Math.floor(block / sets);
			const slots = cache[set]!;
			const found = slots.findIndex((e) => e.tag === tag);
			if (found >= 0) {
				slots[found]!.used = t;
				hits++;
				steps.push({ addr, set, tag, hit: true });
				return;
			}
			if (slots.length < ways) {
				slots.push({ tag, used: t });
			} else {
				let victim = 0;
				for (let i = 1; i < slots.length; i++) if (slots[i]!.used < slots[victim]!.used) victim = i;
				slots[victim] = { tag, used: t };
			}
			steps.push({ addr, set, tag, hit: false });
		});
		const total = steps.length;
		return { steps, hits, misses: total - hits, total, rate: total ? (hits / total) * 100 : 0 };
	});

	const hex = (n: number, width = 4) => n.toString(16).toUpperCase().padStart(width, '0');
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>A cache you can configure</h3>
		</div>
		<div class="stat">
			<span class="rate tabular">{run.rate.toFixed(0)}%</span>
			<span class="eyebrow">hit rate</span>
		</div>
	</div>

	<div class="controls">
		<label
			>cache size
			<select bind:value={size}>
				{#each SIZES as s (s)}<option value={s}>{s} B</option>{/each}
			</select>
		</label>
		<label
			>line size
			<select bind:value={line}>
				{#each LINES as l (l)}<option value={l}>{l} B</option>{/each}
			</select>
		</label>
		<label
			>ways
			<select bind:value={ways}>
				{#each wayOptions as w (w)}<option value={w}>{w} way{w > 1 ? 's' : ''}</option>{/each}
			</select>
		</label>
		<span class="chip">sets: {sets}</span>
	</div>

	<div class="traces">
		{#each TRACES as t (t.id)}
			<button type="button" class:active={t.id === traceId} onclick={() => (traceId = t.id)}>
				{t.label}
			</button>
		{/each}
	</div>
	<p class="note">{trace.note}</p>

	<div class="strip" aria-label="One cell per access, green for a hit and copper for a miss">
		{#each run.steps as s, i (i)}
			<div
				class="cell"
				class:hit={s.hit}
				class:miss={!s.hit}
				title={`access ${i + 1}: addr 0x${hex(s.addr)} set ${s.set} tag ${s.tag} ${s.hit ? 'hit' : 'miss'}`}
			>
				<span class="addr tabular">{hex(s.addr)}</span>
				<span class="dot" aria-hidden="true"></span>
			</div>
		{/each}
	</div>

	<div class="legend">
		<span><i class="hit"></i>hit</span>
		<span><i class="miss"></i>miss</span>
		<span class="sep">·</span>
		<span class="tabular">{run.hits} hits / {run.misses} misses of {run.total}</span>
	</div>

	<p class="hint">
		Swap the trace to <strong>Two tags, one set</strong> and step the ways from 1 to 2. The address stream
		does not change; the associativity does, and the hit count follows.
	</p>
</div>

<style>
	.lab {
		margin: 1.8rem 0;
		padding: 1.2rem 1.3rem 1.3rem;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.9rem;
	}
	.head h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.stat {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.1rem;
	}
	.rate {
		font-size: 1.5rem;
		line-height: 1;
		color: var(--signal);
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0.7rem 1rem;
	}
	.controls label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.controls select {
		font: inherit;
		font-size: 0.85rem;
		text-transform: none;
		letter-spacing: normal;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.3rem 0.45rem;
	}
	.chip {
		align-self: center;
	}
	.traces {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-top: 1rem;
	}
	.traces button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.7rem;
		font: inherit;
		font-size: 0.78rem;
		color: var(--steel);
		background: none;
		cursor: pointer;
	}
	.traces button.active {
		color: var(--ink);
		border-color: var(--signal);
		background: var(--wash);
	}
	.note {
		margin: 0.6rem 0 0.9rem;
		font-size: 0.83rem;
		color: var(--steel);
		min-height: 2.4em;
	}
	.strip {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
	}
	.cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.2rem;
		padding: 0.25rem 0.25rem 0.3rem;
		border-radius: 4px;
		border: 1px solid var(--hairline);
		background: var(--sunken);
	}
	.cell .addr {
		font-size: 0.58rem;
		color: var(--steel);
	}
	.cell .dot {
		width: 100%;
		height: 0.4rem;
		border-radius: 2px;
	}
	.cell.hit {
		border-color: color-mix(in oklab, var(--signal) 55%, var(--hairline));
	}
	.cell.hit .dot {
		background: var(--signal);
	}
	.cell.miss {
		border-color: color-mix(in oklab, var(--copper) 55%, var(--hairline));
	}
	.cell.miss .dot {
		background: var(--copper);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		margin-top: 0.8rem;
		font-size: 0.78rem;
		color: var(--steel);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.legend i {
		width: 0.8rem;
		height: 0.5rem;
		border-radius: 2px;
	}
	.legend i.hit {
		background: var(--signal);
	}
	.legend i.miss {
		background: var(--copper);
	}
	.legend .sep {
		color: var(--hairline-strong);
	}
	.hint {
		margin: 0.9rem 0 0;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
