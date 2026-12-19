<script module lang="ts">
	// A per-instance id, so two canvases on one page never share SVG marker ids.
	let byoCount = 0;
</script>

<script lang="ts">
	/**
	 * The build-your-own primitive. A reader places component types from a palette
	 * onto a small grid and wires them together, then checks the arrangement
	 * against the exercise's goal. It is deliberately small: place, move, delete,
	 * connect, and label a connection with the interface it carries. No free-for-all
	 * editor, so the reader builds one shape and the check can read it.
	 *
	 * Everything the reader does is a pure change to a `BuildState`; this component
	 * only renders that state and the check result. The pieces reuse the design
	 * map's role silhouettes, so the canvas looks like the rest of the site.
	 */
	import { tick } from 'svelte';
	import { silhouette } from '$lib/components/diagram/silhouette';
	import { animateValue, prefersReducedMotion } from './motion';
	import BuildPiece from './BuildPiece.svelte';
	import {
		GRID_COLS,
		GRID_ROWS,
		KIND_LABEL,
		KIND_COLOR,
		KIND_SHAPE,
		addLink,
		addPiece,
		emptyState,
		movePiece,
		nextId,
		pieceAt,
		pieceById,
		removeLink,
		removePiece,
		setLinkLabel,
		setPieceLabel,
		type BuildState,
		type CanvasExercise,
		type CheckResult,
		type PaletteKind,
	} from './buildModel';

	let {
		exercise,
		onResult,
	}: {
		exercise: CanvasExercise;
		/** Told the check result after each Check, and null on Reset. A page uses
		    it to know the reader met the goal; the canvas itself does not need it. */
		onResult?: (result: CheckResult | null) => void;
	} = $props();

	const uid = `byo-${++byoCount}`;

	let board = $state<BuildState>(emptyState());
	/** The kind in hand, waiting for a cell. */
	let armed = $state<PaletteKind | null>(null);
	/** The piece the reader picked, so its name, connect and delete are at hand. */
	let selectedId = $state<string | null>(null);
	/** The piece a connection starts from. */
	let linkFrom = $state<string | null>(null);
	/** The piece being moved, waiting for a target cell. */
	let movingId = $state<string | null>(null);
	/** The cell the keyboard cursor is on. */
	let cursor = $state<{ col: number; row: number }>({ col: 0, row: 0 });
	let result = $state<CheckResult | null>(null);
	let announcement = $state('');
	let pulseId = $state<string | null>(null);
	let pulse = $state(0);

	/** Put a short line in the polite live region, for a screen reader. */
	function announce(message: string) {
		announcement = message;
	}

	let gridEl = $state<HTMLElement | null>(null);
	let gridW = $state(0);
	let gridH = $state(0);

	const rows = Array.from({ length: GRID_ROWS }, (_, r) => r);
	const cells = Array.from({ length: GRID_COLS * GRID_ROWS }, (_, i) => ({
		col: i % GRID_COLS,
		row: Math.floor(i / GRID_COLS),
	}));

	const cellW = $derived(gridW / GRID_COLS);
	const cellH = $derived(gridH / GRID_ROWS);

	function centerOf(id: string): { x: number; y: number } | null {
		const p = pieceById(board, id);
		return p ? { x: (p.col + 0.5) * cellW, y: (p.row + 0.5) * cellH } : null;
	}

	/** Where a line from one cell to another leaves the cell, held off the piece. */
	function edgeOf(
		from: { x: number; y: number },
		to: { x: number; y: number },
		gap: number,
	): { x: number; y: number } {
		const dx = to.x - from.x;
		const dy = to.y - from.y;
		const len = Math.hypot(dx, dy) || 1;
		const ux = dx / len;
		const uy = dy / len;
		const t = Math.min(
			ux !== 0 ? Math.max(0, cellW / 2 - gap) / Math.abs(ux) : Infinity,
			uy !== 0 ? Math.max(0, cellH / 2 - gap) / Math.abs(uy) : Infinity,
		);
		return { x: from.x + ux * t, y: from.y + uy * t };
	}

	const wires = $derived.by(() =>
		board.links.flatMap((link) => {
			const a = centerOf(link.from);
			const b = centerOf(link.to);
			if (!a || !b) return [];
			return [{ id: link.id, a: edgeOf(a, b, 6), b: edgeOf(b, a, 9), label: link.label }];
		}),
	);

	$effect(() => {
		const el = gridEl;
		if (!el) return;
		const update = () => {
			gridW = el.clientWidth;
			gridH = el.clientHeight;
		};
		update();
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	});

	function pulseOn(id: string) {
		pulseId = id;
		if (prefersReducedMotion()) {
			pulse = 0;
			return;
		}
		pulse = 1;
		animateValue(1, 0, 520, (v) => (pulse = v));
	}

	function clearModes() {
		armed = null;
		linkFrom = null;
		movingId = null;
	}

	function nameOf(id: string): string {
		return pieceById(board, id)?.label ?? 'piece';
	}

	function arm(kind: PaletteKind) {
		clearModes();
		selectedId = null;
		armed = armed === kind ? null : kind;
		if (armed) announce(`${KIND_LABEL[kind]} in hand. Pick an empty cell to place it.`);
	}

	function place(kind: PaletteKind, col: number, row: number) {
		const id = nextId('p', board.pieces);
		board = addPiece(board, { id, kind, label: KIND_LABEL[kind], col, row });
		selectedId = id;
		clearModes();
		pulseOn(id);
		announce(`${KIND_LABEL[kind]} placed.`);
	}

	function connect(from: string, to: string) {
		const before = board.links.length;
		board = addLink(board, from, to, nextId('l', board.links));
		if (board.links.length === before) {
			announce('That connection is already drawn.');
		} else {
			announce(`Connected ${nameOf(from)} to ${nameOf(to)}.`);
			pulseOn(to);
		}
		linkFrom = null;
		selectedId = to;
	}

	function select(id: string) {
		selectedId = id;
		linkFrom = null;
		movingId = null;
		armed = null;
		announce(`${nameOf(id)} selected.`);
	}

	function startLink(id: string) {
		clearModes();
		selectedId = id;
		linkFrom = id;
		announce(`Connecting from ${nameOf(id)}. Pick the piece it leads to.`);
	}

	function startMove(id: string) {
		clearModes();
		selectedId = id;
		movingId = id;
		announce(`Moving ${nameOf(id)}. Pick an empty cell to drop it.`);
	}

	function remove(id: string) {
		const name = nameOf(id);
		board = removePiece(board, id);
		if (selectedId === id) selectedId = null;
		if (linkFrom === id) linkFrom = null;
		if (movingId === id) movingId = null;
		announce(`${name} removed.`);
	}

	function deleteAtCursor() {
		const piece = pieceAt(board, cursor.col, cursor.row);
		if (piece) remove(piece.id);
		else announce('Nothing here to remove.');
	}

	/** What Enter or Space does on a cell: place, drop, connect, or select. */
	function activateCell(col: number, row: number) {
		const piece = pieceAt(board, col, row);
		if (movingId) {
			if (piece && piece.id !== movingId) {
				announce('That cell is taken.');
				return;
			}
			board = movePiece(board, movingId, col, row);
			announce('Moved.');
			movingId = null;
			return;
		}
		if (linkFrom) {
			if (!piece) {
				announce('Pick a piece to connect to, not an empty cell.');
				return;
			}
			connect(linkFrom, piece.id);
			return;
		}
		if (piece) {
			select(piece.id);
			return;
		}
		if (armed) {
			place(armed, col, row);
			return;
		}
		announce('Empty cell. Pick a component from the palette, then a cell.');
	}

	async function moveCursor(dc: number, dr: number) {
		cursor = {
			col: Math.min(GRID_COLS - 1, Math.max(0, cursor.col + dc)),
			row: Math.min(GRID_ROWS - 1, Math.max(0, cursor.row + dr)),
		};
		await tick();
		gridEl?.querySelector<HTMLElement>(`[data-cell="${cursor.col},${cursor.row}"]`)?.focus();
	}

	function onGridKey(e: KeyboardEvent) {
		switch (e.key) {
			case 'ArrowLeft':
				e.preventDefault();
				void moveCursor(-1, 0);
				break;
			case 'ArrowRight':
				e.preventDefault();
				void moveCursor(1, 0);
				break;
			case 'ArrowUp':
				e.preventDefault();
				void moveCursor(0, -1);
				break;
			case 'ArrowDown':
				e.preventDefault();
				void moveCursor(0, 1);
				break;
			case 'Enter':
			case ' ':
				e.preventDefault();
				activateCell(cursor.col, cursor.row);
				break;
			case 'Delete':
			case 'Backspace':
				e.preventDefault();
				deleteAtCursor();
				break;
			case 'c':
			case 'C': {
				e.preventDefault();
				const piece = pieceAt(board, cursor.col, cursor.row);
				if (piece) startLink(piece.id);
				else announce('Pick a piece to start a connection from.');
				break;
			}
			case 'm':
			case 'M': {
				e.preventDefault();
				const piece = pieceAt(board, cursor.col, cursor.row);
				if (piece) startMove(piece.id);
				else announce('Pick a piece to move.');
				break;
			}
			case 'Escape':
				e.preventDefault();
				clearModes();
				announce('Cancelled.');
				break;
		}
	}

	function runCheck() {
		result = exercise.check(board);
		onResult?.(result);
	}

	function reset() {
		board = emptyState();
		clearModes();
		selectedId = null;
		result = null;
		onResult?.(null);
		announce('Canvas cleared.');
	}

	const selected = $derived(selectedId ? pieceById(board, selectedId) : undefined);

	const hint = $derived.by(() => {
		if (movingId) return 'Pick an empty cell to drop the piece. Escape cancels.';
		if (linkFrom) return `Connecting from ${nameOf(linkFrom)}. Pick the piece it leads to.`;
		if (armed) return `${KIND_LABEL[armed]} in hand. Pick an empty cell to place it.`;
		return 'Pick a component, then a cell. Connect, move, and remove with the keys below.';
	});
</script>

<div class="byo">
	<p class="goal"><span class="goal-tag">Goal</span>{exercise.goal}</p>

	<div class="palette" role="group" aria-label="Components to place">
		{#each exercise.palette as kind (kind)}
			{@const mini = silhouette(KIND_SHAPE[kind], 40, 24)}
			<button
				type="button"
				class="palette-item"
				class:armed={armed === kind}
				aria-pressed={armed === kind}
				onclick={() => arm(kind)}
			>
				<svg class="mini" viewBox="0 0 40 24" width="40" height="24" aria-hidden="true" focusable="false">
					<path class="mini-fill" style="--role: {KIND_COLOR[kind]}" d={mini.outline} />
					{#if mini.rim}<path class="mini-rim" style="--role: {KIND_COLOR[kind]}" d={mini.rim} />{/if}
				</svg>
				<span>{KIND_LABEL[kind]}</span>
			</button>
		{/each}
	</div>

	<p class="hint">{hint}</p>

	<div
		class="grid"
		class:moving={movingId !== null}
		class:linking={linkFrom !== null}
		role="grid"
		tabindex="-1"
		aria-label={`Build canvas: ${GRID_COLS} columns, ${GRID_ROWS} rows`}
		bind:this={gridEl}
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
					<path d="M 0 0 L 10 5 L 0 10 z" class="arrow" />
				</marker>
			</defs>
			{#each wires as w (w.id)}
				<line
					class="wire"
					x1={w.a.x}
					y1={w.a.y}
					x2={w.b.x}
					y2={w.b.y}
					marker-end={`url(#${uid}-arrow)`}
				/>
				<text class="wire-label" x={(w.a.x + w.b.x) / 2} y={(w.a.y + w.b.y) / 2 - 5}>
					{w.label || 'interface?'}
				</text>
			{/each}
		</svg>

		{#each rows as row (row)}
			<div class="row" role="row">
				{#each cells.filter((c) => c.row === row) as cell (cell.col)}
					{@const piece = pieceAt(board, cell.col, cell.row)}
					{@const isCursor = cursor.col === cell.col && cursor.row === cell.row}
					{@const isSelected = piece !== undefined && piece.id === selectedId}
					<div
						class="cell"
						class:selected={isSelected}
						class:source={piece !== undefined && piece.id === linkFrom}
						role="gridcell"
						tabindex={isCursor ? 0 : -1}
						data-cell={`${cell.col},${cell.row}`}
						aria-label={piece
							? `${piece.label}, ${KIND_LABEL[piece.kind]}, column ${cell.col + 1}, row ${cell.row + 1}`
							: `Empty cell, column ${cell.col + 1}, row ${cell.row + 1}`}
						onfocus={() => (cursor = { col: cell.col, row: cell.row })}
						onclick={() => activateCell(cell.col, cell.row)}
						onkeydown={onGridKey}
					>
						{#if piece}
							<BuildPiece {piece} pulse={pulseId === piece.id ? pulse : 0} />
						{/if}
					</div>
				{/each}
			</div>
		{/each}
	</div>

	<div class="controls">
		<button type="button" onclick={runCheck}>Check</button>
		<button type="button" onclick={reset}>Reset</button>
		<span class="keys tabular">Tab to a cell, arrows to move, Enter to act, C connect, M move, Del remove</span>
	</div>

	{#if result}
		<p class="result" class:pass={result.pass} class:fail={!result.pass} role="status">
			<span class="result-mark" aria-hidden="true">{result.pass ? 'Pass' : 'Not yet'}</span>
			{result.message}
		</p>
	{/if}

	{#if selected}
		<div class="inspector">
			<label class="field">
				<span>Name</span>
				<input
					type="text"
					value={selected.label}
					oninput={(e) => (board = setPieceLabel(board, selected.id, e.currentTarget.value))}
				/>
			</label>
			<button type="button" onclick={() => startLink(selected.id)}>Connect from here</button>
			<button type="button" onclick={() => startMove(selected.id)}>Move</button>
			<button type="button" class="danger" onclick={() => remove(selected.id)}>Delete</button>
		</div>
	{/if}

	{#if board.links.length}
		<ul class="connections">
			{#each board.links as link (link.id)}
				<li>
					<span class="conn-pair">{nameOf(link.from)} → {nameOf(link.to)}</span>
					<label class="field grow">
						<span class="sr-only">Interface from {nameOf(link.from)} to {nameOf(link.to)}</span>
						<input
							type="text"
							placeholder="interface, e.g. GET /limits"
							value={link.label}
							oninput={(e) => (board = setLinkLabel(board, link.id, e.currentTarget.value))}
						/>
					</label>
					<button
						type="button"
						class="danger"
						aria-label={`Remove connection from ${nameOf(link.from)} to ${nameOf(link.to)}`}
						onclick={() => (board = removeLink(board, link.id))}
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
	.byo {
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

	.palette {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.palette-item {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: var(--die);
		color: var(--ink);
		padding: 0.2rem 0.6rem 0.2rem 0.3rem;
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
	}
	.palette-item:hover {
		border-color: var(--signal);
	}
	.palette-item.armed {
		border-color: var(--signal);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--signal) 25%, transparent);
	}
	.mini {
		display: block;
	}
	.mini-fill {
		fill: color-mix(in oklab, var(--die) 88%, var(--role));
		stroke: var(--role);
		stroke-width: 1.2;
	}
	.mini-rim {
		fill: none;
		stroke: var(--role);
		stroke-width: 1.2;
	}

	.hint {
		margin: 0;
		min-height: 1.1rem;
		font-size: 0.78rem;
		color: var(--steel);
	}

	.grid {
		position: relative;
		display: flex;
		flex-direction: column;
		height: clamp(15rem, 34vh, 20rem);
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		overflow: hidden;
	}
	.grid.linking,
	.grid.moving {
		box-shadow: inset 0 0 0 2px color-mix(in oklab, var(--signal) 40%, transparent);
	}
	.row {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		flex: 1;
		min-height: 0;
	}
	.cell {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 6px;
		border-right: 1px dashed var(--hairline);
		border-bottom: 1px dashed var(--hairline);
		outline: none;
	}
	.row .cell:last-child {
		border-right: none;
	}
	.row:last-child .cell {
		border-bottom: none;
	}
	.cell:focus-visible {
		box-shadow: inset 0 0 0 2px var(--signal);
		border-radius: 4px;
	}
	.cell.selected {
		background: color-mix(in oklab, var(--signal) 10%, transparent);
	}
	.cell.source {
		background: color-mix(in oklab, var(--signal) 18%, transparent);
	}

	.wires {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
		z-index: 2;
	}
	.wire {
		stroke: var(--signal);
		stroke-width: 1.8;
	}
	.arrow {
		fill: var(--signal);
	}
	.wire-label {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--ink);
		text-anchor: middle;
		paint-order: stroke;
		stroke: var(--sunken);
		stroke-width: 3px;
		stroke-linejoin: round;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.controls button,
	.inspector button,
	.connections button {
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
	.inspector button:hover,
	.connections button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	button.danger:hover {
		border-color: var(--copper);
		color: var(--copper);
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

	.inspector {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0.6rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--die);
	}
	.field {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.78rem;
		color: var(--steel);
	}
	.field.grow {
		flex: 1;
		min-width: 8rem;
	}
	.field input {
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.25rem 0.4rem;
		min-width: 0;
		flex: 1;
	}
	.field input:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 1px;
	}

	.connections {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	.connections li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.conn-pair {
		font-family: var(--font-data);
		font-size: 0.76rem;
		color: var(--ink);
		white-space: nowrap;
	}

	button:focus-visible,
	.palette-item:focus-visible {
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
