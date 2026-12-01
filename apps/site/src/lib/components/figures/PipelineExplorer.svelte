<script lang="ts">
	/**
	 * Step the clock and watch five instructions move through the pipeline. Toggle
	 * forwarding and the load-use and ALU hazards either forward or stall, so the
	 * cycle count and CPI change in front of you.
	 *
	 * The schedule is a small model, not silicon: each instruction enters fetch one
	 * cycle after the previous, and a hazard pushes a consumer's fetch back until
	 * the producer's result is ready. Without forwarding that means waiting for
	 * write-back; with forwarding an ALU result is ready a cycle after execute, and
	 * a load one cycle later still. The stall counts are the model's, labelled as
	 * such, and they match the lab simulator.
	 */
	type PInsn = { asm: string; dest: number | null; srcs: number[]; isLoad: boolean };

	const PROGRAM: PInsn[] = [
		{ asm: 'lw  r1, 0(r2)', dest: 1, srcs: [2], isLoad: true },
		{ asm: 'add r3, r1, r4', dest: 3, srcs: [1, 4], isLoad: false },
		{ asm: 'sub r5, r3, r6', dest: 5, srcs: [3, 6], isLoad: false },
		{ asm: 'and r7, r5, r6', dest: 7, srcs: [5, 6], isLoad: false },
		{ asm: 'or  r8, r7, r6', dest: 8, srcs: [7, 6], isLoad: false },
	];

	const STAGES = ['IF', 'ID', 'EX', 'MEM', 'WB'];
	const TONES = ['var(--chart-5)', 'var(--chart-2)', 'var(--chart-4)', 'var(--chart-3)', 'var(--chart-6)'];

	let forwarding = $state(true);
	let current = $state(1);

	function schedule(program: PInsn[], fwd: boolean) {
		const n = program.length;
		const IF: number[] = [];
		for (let i = 0; i < n; i++) {
			let earliest = i > 0 ? IF[i - 1]! + 1 : 1;
			for (let j = 0; j < i; j++) {
				const p = program[j]!;
				if (p.dest != null && program[i]!.srcs.includes(p.dest)) {
					const need = fwd ? (p.isLoad ? IF[j]! + 2 : IF[j]! + 1) : IF[j]! + 4;
					if (need > earliest) earliest = need;
				}
			}
			IF[i] = earliest;
		}
		const slots = IF.map((f) => [f, f + 1, f + 2, f + 3, f + 4]);
		const total = IF[n - 1]! + 4;
		return { slots, total, stall: total - (n + 4) };
	}

	const sched = $derived(schedule(PROGRAM, forwarding));
	const total = $derived(sched.total);

	const retired = $derived(PROGRAM.filter((_, i) => sched.slots[i]![4]! <= current).length);
	const cpi = $derived(total / PROGRAM.length);

	function step() {
		if (current < total) current += 1;
	}
	function reset() {
		current = 1;
	}
	function toggle() {
		forwarding = !forwarding;
		current = 1;
	}

	const CELL = 26;
	const X0 = 66;
	const Y0 = 34;
	const W = 21;
	const H = 26;
	const cols = $derived(total);
	const svgW = $derived(X0 + cols * CELL + 12);
	const x = (c: number) => X0 + (c - 1) * CELL;
	const y = (s: number) => Y0 + s * CELL;
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>Step the pipeline</h3>
		</div>
		<div class="controls">
			<label class="switch">
				<input type="checkbox" checked={forwarding} onchange={toggle} />
				Forwarding
			</label>
			<button type="button" onclick={step}>Step</button>
			<button type="button" class="reset" onclick={reset}>Reset</button>
		</div>
	</div>

	<ul class="program">
		{#each PROGRAM as insn, i (insn.asm)}
			<li class:hazard={sched.slots[i]![0]! > i + 1}>
				<span class="idx tabular">{i}</span>
				<span class="asm">{insn.asm}</span>
			</li>
		{/each}
	</ul>

	<div class="scroll">
		<svg viewBox={`0 0 ${svgW} 230`} role="img" aria-label="Pipeline timing grid for the stepping explorer">
			{#each Array.from({ length: cols }, (_, i) => i + 1) as c (c)}
				<text class="axis" x={x(c) + W / 2} y={Y0 - 10}>{c}</text>
			{/each}

			{#each STAGES as st, s (st)}
				<text class="stage" x={X0 - 12} y={y(s) + H / 2 + 4} text-anchor="end">{st}</text>
				{#each Array.from({ length: cols }, (_, i) => i + 1) as c (c)}
					<rect class="track" x={x(c)} y={y(s)} width={W} height={H} rx="4" />
				{/each}
			{/each}

			{#each PROGRAM as insn, i (insn.asm)}
				{#each sched.slots[i] as cyc, s (s)}
					{@const done = cyc <= current}
					<rect
						class="cell"
						class:active={cyc === current}
						x={x(cyc)}
						y={y(s)}
						width={W}
						height={H}
						rx="4"
						fill={done ? TONES[i] : 'none'}
						opacity={done ? 1 : 0}
					/>
				{/each}
			{/each}

			<line class="now" x1={x(current) + W / 2} y1={Y0 - 6} x2={x(current) + W / 2} y2={y(4) + H + 4} />
		</svg>
	</div>

	<div class="readout">
		<span>Cycle</span><b class="tabular">{current}</b>
		<span class="op">·</span>
		<span>Retired</span><b class="tabular">{retired}/{PROGRAM.length}</b>
		<span class="op">·</span>
		<span>Total cycles</span><b class="tabular">{total}</b>
		<span class="op">·</span>
		<span>Stalls</span><b class="tabular" class:on={sched.stall > 0}>{sched.stall}</b>
		<span class="op">·</span>
		<span>CPI</span><b class="tabular">{cpi.toFixed(2)}</b>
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
		margin-bottom: 0.8rem;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.controls {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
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
	.switch {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.82rem;
		color: var(--steel);
	}
	.program {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.9rem;
		margin: 0 0 0.9rem;
		padding: 0;
		font-size: 0.78rem;
	}
	.program li {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		color: var(--steel);
	}
	.program li.hazard .asm {
		color: var(--copper);
	}
	.idx {
		color: var(--hairline-strong);
	}
	.asm {
		font-family: var(--font-data);
		color: var(--ink);
	}
	.scroll {
		overflow-x: auto;
	}
	svg {
		display: block;
		height: auto;
		min-width: 30rem;
	}
	.track {
		fill: var(--sunken);
	}
	.cell {
		stroke: var(--hairline-strong);
		stroke-width: 1;
		transition: opacity 0.12s ease;
	}
	.cell.active {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.now {
		stroke: var(--signal);
		stroke-width: 1.4;
	}
	.axis {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.stage {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.readout {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.82rem;
		color: var(--steel);
		flex-wrap: wrap;
		margin-top: 0.6rem;
	}
	.readout b {
		font-size: 1rem;
		color: var(--ink);
	}
	.readout b.on {
		color: var(--copper);
	}
	.op {
		color: var(--hairline-strong);
	}
</style>
