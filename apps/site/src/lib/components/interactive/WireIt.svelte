<script module lang="ts">
	// A per-instance id, so two boards on one page never share SVG marker ids.
	let wireCount = 0;
</script>

<script lang="ts">
	/**
	 * The wire-it primitive. A fixed set of parts sits on a small board, each with
	 * named input and output ports. The reader draws a wire from an output port to
	 * an input port, and removes a wire again, then checks the wiring against the
	 * exercise's goal. It is deliberately small: place nothing, move nothing, just
	 * connect and cut, so the reader builds one circuit and the check can read it.
	 *
	 * The board is a pure `WireBoard`; every edit is one of the pure functions in
	 * wireModel, and this component only draws the board and the check result. On a
	 * failed check the result names the part and port at fault, not merely "wrong".
	 */
	import { animateValue, prefersReducedMotion } from './motion';
	import {
		addWire,
		canConnect,
		partOfPort,
		removeWire,
		wireInto,
		type Port,
		type WireBoard,
		type WireExercise,
		type WireResult,
	} from './wireModel';

	let {
		exercise,
		onResult,
	}: {
		exercise: WireExercise;
		/** Told the check result after each Check, and null on Clear. */
		onResult?: (result: WireResult | null) => void;
	} = $props();

	const uid = `wire-${++wireCount}`;

	/** The starting board: the exercise's fixed parts, no wires yet. */
	const startBoard = (): WireBoard => ({ parts: exercise.parts, wires: [] });
	let board = $state<WireBoard>(startBoard());
	/** The output port a wire is being drawn from, or null. */
	let source = $state<string | null>(null);
	let result = $state<WireResult | null>(null);
	let announcement = $state('');
	let pulsePort = $state<string | null>(null);
	let pulse = $state(0);

	let boardEl = $state<HTMLElement | null>(null);
	/** Each port's centre, in board pixels, so the wires can be drawn. */
	let portPos = $state<Record<string, { x: number; y: number }>>({});

	const cols = $derived(Math.max(...exercise.parts.map((p) => p.col)) + 1);

	function announce(message: string) {
		announcement = message;
	}

	/** The plain name of a port, part first, for the live region. */
	function portName(port: Port): string {
		const part = partOfPort(board, port.id);
		return part ? `${part.label}, ${port.label}` : port.label;
	}

	/** Measure every port anchor, so a wire can run from centre to centre. */
	function measure() {
		const el = boardEl;
		if (!el) return;
		const base = el.getBoundingClientRect();
		const next: Record<string, { x: number; y: number }> = {};
		el.querySelectorAll<HTMLElement>('[data-anchor]').forEach((anchor) => {
			const r = anchor.getBoundingClientRect();
			next[anchor.dataset.anchor!] = {
				x: r.left + r.width / 2 - base.left,
				y: r.top + r.height / 2 - base.top,
			};
		});
		portPos = next;
	}

	$effect(() => {
		const el = boardEl;
		if (!el) return;
		measure();
		const ro = new ResizeObserver(() => measure());
		ro.observe(el);
		return () => ro.disconnect();
	});

	/** Hold a line off each port, so the arrowhead sits clear of the part. */
	function trim(
		a: { x: number; y: number },
		b: { x: number; y: number },
		start: number,
		end: number,
	): { a: { x: number; y: number }; b: { x: number; y: number } } {
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const len = Math.hypot(dx, dy) || 1;
		const ux = dx / len;
		const uy = dy / len;
		return {
			a: { x: a.x + ux * start, y: a.y + uy * start },
			b: { x: b.x - ux * end, y: b.y - uy * end },
		};
	}

	const wireLines = $derived.by(() =>
		board.wires.flatMap((w) => {
			const a = portPos[w.from];
			const b = portPos[w.to];
			if (!a || !b) return [];
			const t = trim(a, b, 4, 8);
			return [{ id: w.id, a: t.a, b: t.b }];
		}),
	);

	function pulseOn(portId: string) {
		pulsePort = portId;
		if (prefersReducedMotion()) {
			pulse = 0;
			return;
		}
		pulse = 1;
		animateValue(1, 0, 520, (v) => (pulse = v));
	}

	function activatePort(port: Port) {
		if (port.role === 'out') {
			if (source === port.id) {
				source = null;
				announce(`${portName(port)} deselected.`);
				return;
			}
			source = port.id;
			announce(`${portName(port)} selected. Pick an input port to connect it to.`);
			return;
		}

		if (!source) {
			announce(
				wireInto(board, port.id)
					? `${portName(port)} already has a wire. Remove it first, or pick an output to start a new one.`
					: 'Pick an output port first, then an input port to finish the wire.',
			);
			return;
		}

		const from = source;
		const check = canConnect(board, from, port.id);
		if (!check.ok) {
			announce(check.reason);
			return;
		}
		board = addWire(board, from, port.id);
		pulseOn(port.id);
		announce(`Connected ${portName(port)}.`);
		source = null;
	}

	function cut(id: string) {
		board = removeWire(board, id);
		announce('Wire removed.');
	}

	function onBoardKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && source) {
			e.preventDefault();
			source = null;
			announce('Cancelled.');
		}
	}

	function runCheck() {
		result = exercise.check(board);
		onResult?.(result);
		announce(result.pass ? `Correct. ${result.message}` : result.message);
	}

	function reset() {
		board = startBoard();
		source = null;
		result = null;
		onResult?.(null);
		announce('Board cleared.');
	}

	const hint = $derived(
		source
			? 'Pick an input port to finish the wire. Escape cancels.'
			: 'Pick an output port, then an input port. Remove a wire with its Remove button.',
	);
</script>

<div class="wire" data-exercise={exercise.id}>
	<p class="goal"><span class="goal-tag">Goal</span>{exercise.goal}</p>

	<p class="hint">{hint}</p>

	<div
		class="board"
		bind:this={boardEl}
		style="grid-template-columns: repeat({cols}, minmax(104px, 1fr));"
	>
		<svg class="wires" aria-hidden="true" focusable="false">
			<defs>
				<marker
					id={`${uid}-arrow`}
					viewBox="0 0 10 10"
					refX="9"
					refY="5"
					markerWidth="6"
					markerHeight="6"
					orient="auto-start-reverse"
				>
					<path class="arrow" d="M 0 0 L 10 5 L 0 10 z" />
				</marker>
			</defs>
			{#each wireLines as w (w.id)}
				<line
					class="wire-line"
					x1={w.a.x}
					y1={w.a.y}
					x2={w.b.x}
					y2={w.b.y}
					marker-end={`url(#${uid}-arrow)`}
				/>
			{/each}
		</svg>

		{#each exercise.parts as part (part.id)}
			<div
				class="part"
				data-kind={part.kind}
				style="grid-column: {part.col + 1}; grid-row: {part.row + 1};"
			>
				<div class="part-body">
					<span class="part-label">{part.label}</span>
					{#if part.detail}<span class="part-detail">{part.detail}</span>{/if}
				</div>

				<div class="ports-row">
					<div class="ports in">
						{#each part.inputs as port (port.id)}
							{@const armed = source !== null && canConnect(board, source, port.id).ok}
							<button
								type="button"
								class="port in"
								class:armed
								class:selected={source === port.id}
								data-port={port.id}
								aria-label={`${part.label}, ${port.label}`}
								onclick={() => activatePort(port)}
								onkeydown={onBoardKey}
							>
								<span
									class="dot"
									data-anchor={port.id}
									style="--pulse: {pulsePort === port.id ? pulse : 0}"
								></span>
								<span class="port-text">{port.short ?? port.label}</span>
							</button>
						{/each}
					</div>

					<div class="ports out">
						{#each part.outputs as port (port.id)}
							<button
								type="button"
								class="port out"
								class:selected={source === port.id}
								data-port={port.id}
								aria-label={`${part.label}, ${port.label}`}
								onclick={() => activatePort(port)}
								onkeydown={onBoardKey}
							>
								<span class="port-text">{port.short ?? port.label}</span>
								<span
									class="dot"
									data-anchor={port.id}
									style="--pulse: {pulsePort === port.id ? pulse : 0}"
								></span>
							</button>
						{/each}
					</div>
				</div>
			</div>
		{/each}
	</div>

	<div class="controls">
		<button type="button" class="check" onclick={runCheck}>Check</button>
		<button type="button" onclick={reset}>Clear</button>
		<span class="keys tabular">Tab to a port, Enter to select or connect, Escape to cancel</span>
	</div>

	{#if result}
		<p class="result" class:pass={result.pass} class:fail={!result.pass} role="status">
			<span class="result-mark" aria-hidden="true">{result.pass ? 'Pass' : 'Not yet'}</span>
			{result.message}
		</p>
	{/if}

	{#if board.wires.length}
		<ul class="wires-list">
			{#each board.wires as w (w.id)}
				{@const fromPart = partOfPort(board, w.from)}
				{@const toPart = partOfPort(board, w.to)}
				<li>
					<span class="wire-pair">{fromPart?.label} → {toPart?.label}</span>
					<button
						type="button"
						class="remove"
						aria-label={`Remove wire from ${fromPart?.label} to ${toPart?.label}`}
						onclick={() => cut(w.id)}
					>
						Remove
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	<p class="sr-only" aria-live="polite">{announcement}</p>
</div>

<style>
	.wire {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.goal {
		margin: 0;
		font-size: 0.9rem;
		color: var(--ink);
	}
	.goal-tag {
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--signal);
		margin-right: 0.5rem;
	}
	.hint {
		margin: 0;
		min-height: 1.1rem;
		font-size: 0.78rem;
		color: var(--steel);
	}

	.board {
		position: relative;
		display: grid;
		gap: 0.5rem;
		padding: 0.8rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		overflow-x: auto;
	}

	.wires {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.wire-line {
		stroke: var(--signal);
		stroke-width: 1.8;
	}
	.arrow {
		fill: var(--signal);
	}

	.part {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		padding: 0.5rem 0.55rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
	}
	.part[data-kind='source'] {
		border-color: color-mix(in oklab, var(--chart-2) 45%, var(--hairline-strong));
	}
	.part[data-kind='sink'] {
		border-color: color-mix(in oklab, var(--chart-4) 45%, var(--hairline-strong));
	}
	.part[data-kind='gate'],
	.part[data-kind='block'] {
		border-color: color-mix(in oklab, var(--chart-1) 40%, var(--hairline-strong));
	}

	.part-body {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1px;
		min-height: 2.2rem;
		justify-content: center;
		text-align: center;
	}
	.part-label {
		font-size: 12px;
		font-weight: 500;
		line-height: 1.2;
		color: var(--ink);
		text-wrap: balance;
	}
	.part-detail {
		font-family: var(--font-data);
		font-size: 9px;
		letter-spacing: 0.04em;
		color: var(--steel);
	}

	.ports-row {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.3rem;
	}
	.ports {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.ports.in {
		align-items: flex-start;
	}
	.ports.out {
		align-items: flex-end;
	}

	.port {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		border: 1px solid transparent;
		border-radius: 6px;
		background: none;
		color: var(--steel);
		font: inherit;
		font-size: 0.68rem;
		padding: 0.05rem 0.15rem;
		cursor: pointer;
	}
	.port:hover {
		color: var(--ink);
	}
	.port.selected {
		color: var(--signal);
		border-color: var(--signal);
	}
	.port.armed {
		color: var(--signal);
		border-color: color-mix(in oklab, var(--signal) 45%, transparent);
	}
	.port:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 1px;
	}
	.port-text {
		white-space: nowrap;
	}
	.dot {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--die);
		border: 1.5px solid var(--steel);
		flex: none;
		box-shadow: 0 0 0 calc(var(--pulse, 0) * 4px)
			color-mix(in oklab, var(--signal) 30%, transparent);
	}
	.port.in .dot {
		border-color: var(--chart-2);
	}
	.port.out .dot {
		border-color: var(--chart-1);
	}
	.port.selected .dot {
		background: var(--signal);
		border-color: var(--signal);
	}
	.port.armed .dot {
		border-color: var(--signal);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.controls button,
	.wires-list button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: var(--die);
		color: var(--ink);
		font: inherit;
		font-size: 0.8rem;
		padding: 0.3rem 0.85rem;
		cursor: pointer;
	}
	.controls button:hover,
	.wires-list button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.controls .check {
		background: var(--ink);
		color: var(--die);
	}
	.controls .check:hover {
		color: var(--signal);
	}
	.keys {
		font-size: 0.72rem;
		color: var(--steel);
	}

	.result {
		display: flex;
		align-items: baseline;
		gap: 0.55rem;
		margin: 0;
		padding: 0.6rem 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		font-size: 0.85rem;
	}
	.result.pass {
		border-color: color-mix(in oklab, var(--chart-4) 55%, var(--hairline));
		background: color-mix(in oklab, var(--chart-4) 10%, var(--die));
	}
	.result.fail {
		border-color: color-mix(in oklab, var(--copper) 55%, var(--hairline));
		background: color-mix(in oklab, var(--copper) 8%, var(--die));
	}
	.result-mark {
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		flex: none;
	}
	.result.pass .result-mark {
		color: var(--chart-4);
	}
	.result.fail .result-mark {
		color: var(--copper);
	}

	.wires-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	.wires-list li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.wire-pair {
		font-family: var(--font-data);
		font-size: 0.76rem;
		color: var(--ink);
	}

	button:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 2px;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}
</style>
