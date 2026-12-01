<script lang="ts">
	/**
	 * The five-stage pipeline as a grid of cycles by stages. Three instructions
	 * flow through, and a load-use hazard opens one bubble: the consumer waits a
	 * cycle before its execute, and the instruction behind it waits too. Hand-drawn
	 * svg in the site palette, not a mermaid sketch.
	 *
	 * Stages run top to bottom (IF, ID, EX, MEM, WB) and cycles left to right.
	 * Each cell is one instruction in one stage in one cycle.
	 */
	type Cell = { cycle: number; stage: number; label: string; tone: string };

	const STAGES = ['IF', 'ID', 'EX', 'MEM', 'WB'];
	const CYCLES = 8;
	const LOAD = 'var(--chart-5)';
	const ADD = 'var(--chart-2)';
	const STORE = 'var(--chart-4)';

	// (cycle, stage) with stage 0 = IF at the top.
	const cells: Cell[] = [
		// lw r1, 0(r2)
		{ cycle: 1, stage: 0, label: 'lw', tone: LOAD },
		{ cycle: 2, stage: 1, label: 'lw', tone: LOAD },
		{ cycle: 3, stage: 2, label: 'lw', tone: LOAD },
		{ cycle: 4, stage: 3, label: 'lw', tone: LOAD },
		{ cycle: 5, stage: 4, label: 'lw', tone: LOAD },
		// add r3, r1, r4 (uses r1, which the load has not written yet)
		{ cycle: 2, stage: 0, label: 'add', tone: ADD },
		{ cycle: 3, stage: 1, label: 'add', tone: ADD },
		{ cycle: 5, stage: 2, label: 'add', tone: ADD },
		{ cycle: 6, stage: 3, label: 'add', tone: ADD },
		{ cycle: 7, stage: 4, label: 'add', tone: ADD },
		// sw r3, 8(r5)
		{ cycle: 3, stage: 0, label: 'sw', tone: STORE },
		{ cycle: 5, stage: 1, label: 'sw', tone: STORE },
		{ cycle: 6, stage: 2, label: 'sw', tone: STORE },
		{ cycle: 7, stage: 3, label: 'sw', tone: STORE },
		{ cycle: 8, stage: 4, label: 'sw', tone: STORE },
	];

	// The stall: the add holds in ID, and the sw holds in IF, both in cycle 4.
	const bubbles = [
		{ cycle: 4, stage: 1 },
		{ cycle: 4, stage: 0 },
	];

	const CELL = 52;
	const X0 = 70;
	const Y0 = 40;
	const W = 44;
	const H = 32;
	const x = (c: number) => X0 + (c - 1) * CELL;
	const y = (s: number) => Y0 + s * CELL;
</script>

<figure class="schematic">
	<svg
		viewBox="0 0 560 330"
		role="img"
		aria-label="Five-stage pipeline grid: a load, then an add that uses the load, with a one-cycle stall bubble"
	>
		<!-- cycle numbers -->
		{#each Array.from({ length: CYCLES }, (_, i) => i + 1) as c (c)}
			<text class="axis" x={x(c) + W / 2} y={Y0 - 12}>{c}</text>
		{/each}
		<text class="axis-title" x={X0 + (CYCLES * CELL) / 2} y={Y0 - 30}>cycle</text>

		<!-- stage labels and grid track -->
		{#each STAGES as st, s (st)}
			<text class="stage" x={X0 - 14} y={y(s) + H / 2 + 4} text-anchor="end">{st}</text>
			{#each Array.from({ length: CYCLES }, (_, i) => i + 1) as c (c)}
				<rect class="track" x={x(c)} y={y(s)} width={W} height={H} rx="5" />
			{/each}
		{/each}

		<!-- instruction cells -->
		{#each cells as cell (cell.cycle + '-' + cell.stage + '-' + cell.label)}
			<rect
				class="cell"
				x={x(cell.cycle)}
				y={y(cell.stage)}
				width={W}
				height={H}
				rx="5"
				fill={cell.tone}
			/>
			<text
				class="clabel"
				x={x(cell.cycle) + W / 2}
				y={y(cell.stage) + H / 2 + 4}
				text-anchor="middle">{cell.label}</text
			>
		{/each}

		<!-- the stall -->
		{#each bubbles as b (b.cycle + '-' + b.stage)}
			<rect
				class="bubble"
				x={x(b.cycle) + 3}
				y={y(b.stage) + 3}
				width={W - 6}
				height={H - 6}
				rx="4"
			/>
		{/each}

		<!-- stall marker -->
		<line class="stall-line" x1={x(4) + W / 2} y1={y(0) - 6} x2={x(4) + W / 2} y2={y(4) + H + 6} />
		<text class="stall-note" x={x(4) + W / 2} y={y(4) + H + 26} text-anchor="middle">stall</text>

		<!-- legend -->
		<g transform="translate(70, 305)">
			<rect class="cell" x="0" y="-10" width="14" height="14" rx="3" fill={LOAD} />
			<text class="legend-label" x="20" y="1">load</text>
			<rect class="cell" x="78" y="-10" width="14" height="14" rx="3" fill={ADD} />
			<text class="legend-label" x="98" y="1">add (uses the load)</text>
			<rect class="cell" x="248" y="-10" width="14" height="14" rx="3" fill={STORE} />
			<text class="legend-label" x="268" y="1">store</text>
		</g>
	</svg>
	<figcaption>
		The load writes its result only at write-back, cycle 5, but the add wants it back in decode.
		The add waits a cycle, and everything behind it waits too. That empty slot is the stall,
		and the cost is one cycle for three instructions.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.8rem 1rem 0.6rem;
	}
	.schematic svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 40rem;
		margin: 0 auto;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
		text-align: center;
	}
	.track {
		fill: var(--sunken);
	}
	.cell {
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	.bubble {
		fill: none;
		stroke: var(--copper);
		stroke-width: 1.4;
		stroke-dasharray: 3 3;
	}
	.stall-line {
		stroke: var(--copper);
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}
	.stall-note {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--copper);
	}
	.axis,
	.axis-title {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.axis-title {
		font-size: 10px;
	}
	.stage {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.clabel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--die);
		text-anchor: middle;
	}
	.legend-label {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--steel);
	}
</style>
