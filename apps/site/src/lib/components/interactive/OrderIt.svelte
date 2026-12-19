<script lang="ts">
	/**
	 * The order-it primitive. A reader is handed a set of stages in a shuffled
	 * order and puts them in the right sequence, then checks the order against the
	 * exercise's goal. It is deliberately small: pick a stage up, move it, drop it,
	 * with a pointer by dragging and with the keyboard by the arrow keys. No
	 * free-for-all, so the reader reorders one list and the check can read it.
	 *
	 * The list is a pure `OrderState` (an array of stage ids); every change is one
	 * of the pure moves in orderModel, and this component only draws that array
	 * and the check result. On a failed check the result names the first pair that
	 * is out of order, and the two stages in that pair are marked in the list.
	 */
	import { tick } from 'svelte';
	import { animateValue, prefersReducedMotion } from './motion';
	import {
		firstWrongPair,
		moveStage,
		shuffledOrder,
		startOrder,
		stageById,
		type OrderExercise,
		type OrderResult,
	} from './orderModel';

	let {
		exercise,
		initial,
		onResult,
	}: {
		exercise: OrderExercise;
		/** A fixed starting order, for a page or a test that wants one. */
		initial?: string[];
		/** Told the check result after each Check, and null on Reset. */
		onResult?: (result: OrderResult | null) => void;
	} = $props();

	/** The initial list: a fixed order when given, else a stable shuffle of the exercise. */
	const firstOrder = (): string[] => initial ?? startOrder(exercise);
	let order = $state<string[]>(firstOrder());
	/** The stage the reader has picked up, waiting to be dropped. */
	let held = $state<string | null>(null);
	/** The stage being dragged with the pointer. */
	let dragging = $state<string | null>(null);
	let result = $state<OrderResult | null>(null);
	/** The first pair found out of order by the last failed check, for the marks. */
	let wrongPair = $state<{ early: string; late: string } | null>(null);
	let announcement = $state('');
	let pulseId = $state<string | null>(null);
	let pulse = $state(0);
	let listEl = $state<HTMLOListElement | null>(null);

	function announce(message: string) {
		announcement = message;
	}

	function nameOf(id: string): string {
		return stageById(exercise, id)?.label ?? id;
	}

	/** Mark a stage briefly after it moves, off under reduced motion. */
	function pulseOn(id: string) {
		pulseId = id;
		if (prefersReducedMotion()) {
			pulse = 0;
			return;
		}
		pulse = 1;
		animateValue(1, 0, 460, (v) => (pulse = v));
	}

	/** Clear marks that a move has just made stale. */
	function clearResult() {
		result = null;
		wrongPair = null;
	}

	async function refocus(id: string) {
		await tick();
		listEl?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus();
	}

	function pickUp(id: string) {
		held = id;
		announce(
			`${nameOf(id)} picked up. Use the up and down arrows to move it, and Space to drop it.`,
		);
	}

	function drop(id: string) {
		held = null;
		announce(`${nameOf(id)} dropped at position ${order.indexOf(id) + 1} of ${order.length}.`);
	}

	function toggle(id: string) {
		clearResult();
		if (held === id) drop(id);
		else pickUp(id);
	}

	function move(id: string, delta: number) {
		const from = order.indexOf(id);
		const to = from + delta;
		if (to < 0 || to >= order.length) {
			announce(delta < 0 ? 'Already at the top.' : 'Already at the bottom.');
			return;
		}
		clearResult();
		order = moveStage(order, from, to);
		pulseOn(id);
		announce(`${nameOf(id)} moved to position ${to + 1} of ${order.length}.`);
	}

	function onKey(e: KeyboardEvent, id: string) {
		if (held !== id) return;
		if (e.key === 'ArrowUp') {
			e.preventDefault();
			move(id, -1);
			void refocus(id);
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			move(id, 1);
			void refocus(id);
		} else if (e.key === 'Escape') {
			e.preventDefault();
			drop(id);
		}
	}

	function onDragStart(e: DragEvent, id: string) {
		dragging = id;
		clearResult();
		if (e.dataTransfer) {
			e.dataTransfer.effectAllowed = 'move';
			e.dataTransfer.setData('text/plain', id);
		}
	}

	function onDragOver(e: DragEvent) {
		if (dragging) e.preventDefault();
	}

	function onDrop(e: DragEvent, targetId: string) {
		e.preventDefault();
		const sourceId = dragging ?? e.dataTransfer?.getData('text/plain') ?? null;
		dragging = null;
		if (!sourceId || sourceId === targetId) return;
		const from = order.indexOf(sourceId);
		const to = order.indexOf(targetId);
		if (from < 0 || to < 0) return;
		order = moveStage(order, from, to);
		pulseOn(sourceId);
		announce(`${nameOf(sourceId)} moved to position ${to + 1} of ${order.length}.`);
	}

	function runCheck() {
		result = exercise.check(order);
		wrongPair = result.pass ? null : firstWrongPair(exercise.order, order);
		onResult?.(result);
		announce(result.pass ? `Correct. ${result.message}` : result.message);
	}

	function reset() {
		order = shuffledOrder(exercise);
		held = null;
		dragging = null;
		clearResult();
		onResult?.(null);
		announce('List shuffled again.');
	}

	const hint = $derived(
		held
			? `${nameOf(held)} picked up. Arrows move it, Space drops it, Escape cancels.`
			: 'Drag a stage, or pick one up and move it with the arrows, then Check.',
	);
</script>

<div class="order">
	<p class="goal"><span class="goal-tag">Goal</span>{exercise.goal}</p>

	<p class="hint">{hint}</p>

	<ol class="stages" bind:this={listEl} aria-label={`Stages in order, ${order.length} of them`}>
		{#each order as id, i (id)}
			{@const stage = stageById(exercise, id)}
			{@const isHeld = held === id}
			{@const isWrong = wrongPair !== null && (wrongPair.early === id || wrongPair.late === id)}
			<li
				class="stage"
				class:held={isHeld}
				class:dragging={dragging === id}
				class:wrong={isWrong}
				style="--pulse: {pulseId === id ? pulse : 0}"
				draggable="true"
				ondragstart={(e) => onDragStart(e, id)}
				ondragover={onDragOver}
				ondrop={(e) => onDrop(e, id)}
				ondragend={() => (dragging = null)}
			>
				<button
					type="button"
					class="row"
					data-id={id}
					aria-pressed={isHeld}
					aria-label={`${stage?.label ?? id}, position ${i + 1} of ${order.length}`}
					onclick={() => toggle(id)}
					onkeydown={(e) => onKey(e, id)}
				>
					<span class="handle" aria-hidden="true">⠿</span>
					<span class="num tabular" aria-hidden="true">{i + 1}</span>
					<span class="label">{stage?.label ?? id}</span>
				</button>
			</li>
		{/each}
	</ol>

	<div class="controls">
		<button type="button" class="check" onclick={runCheck}>Check</button>
		<button type="button" onclick={reset}>Shuffle</button>
	</div>

	{#if result}
		<p class="result" class:pass={result.pass} class:fail={!result.pass}>
			<span class="result-mark" aria-hidden="true">{result.pass ? 'Pass' : 'Not yet'}</span>
			{result.message}
		</p>
	{/if}

	<p class="sr-only" aria-live="polite">{announcement}</p>
</div>

<style>
	.order {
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

	.stages {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		max-width: 32rem;
	}
	.stage {
		display: flex;
		box-shadow: 0 0 0 calc(var(--pulse, 0) * 3px)
			color-mix(in oklab, var(--signal) 22%, transparent);
		border-radius: var(--radius);
	}
	.stage.held .row {
		border-color: var(--signal);
		background: color-mix(in oklab, var(--signal) 12%, var(--die));
	}
	.stage.dragging {
		opacity: 0.55;
	}
	.stage.wrong .row {
		border-color: color-mix(in oklab, var(--copper) 60%, var(--hairline-strong));
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: 100%;
		text-align: left;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		font: inherit;
		font-size: 0.9rem;
		padding: 0.5rem 0.7rem;
		cursor: grab;
	}
	.row:hover {
		border-color: var(--signal);
	}
	.row:active {
		cursor: grabbing;
	}
	.handle {
		font-size: 0.95rem;
		line-height: 1;
		color: var(--steel);
	}
	.num {
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--steel);
		min-width: 1.1rem;
		text-align: right;
	}
	.label {
		flex: 1;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: var(--die);
		color: var(--ink);
		font: inherit;
		font-size: 0.8rem;
		padding: 0.3rem 0.85rem;
		cursor: pointer;
	}
	.controls button:hover {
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

	.result {
		display: flex;
		align-items: baseline;
		gap: 0.55rem;
		margin: 0;
		padding: 0.6rem 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		font-size: 0.85rem;
		max-width: 40rem;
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
