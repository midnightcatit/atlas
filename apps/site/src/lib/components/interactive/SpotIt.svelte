<script lang="ts">
	/**
	 * The spot-it primitive. A reader is shown a short snippet whose lines are
	 * selectable targets and one question: find the line that carries the cost or
	 * the bug. The reader picks a line and checks it against the exercise's own
	 * predicate. The pick is data, a line id, and this component only draws the
	 * lines and the result.
	 *
	 * The lines are a single-select group, so the whole set is reachable by the
	 * keyboard: Tab lands on the group, the arrow keys move between lines, Home and
	 * End jump to the ends, and Enter or Space confirms the current line. A pointer
	 * picks a line the same way. On a failed check the result names why the picked
	 * line is not the one and nudges on toward the right one.
	 */
	import { tick } from 'svelte';
	import { animateValue, prefersReducedMotion } from './motion';
	import { spotLineNumber, type SpotExercise, type SpotResult } from './spotModel';

	let {
		exercise,
		initial = null,
		onResult,
	}: {
		exercise: SpotExercise;
		/** A fixed starting line, for a page or a test that wants one. */
		initial?: string | null;
		/** Told the check result after each Check, and null on Reset. */
		onResult?: (result: SpotResult | null) => void;
	} = $props();

	let picked = $state<string | null>(startLine());
	let result = $state<SpotResult | null>(null);
	let announcement = $state('');
	/** The line marked by a brief pulse after a check, off under reduced motion. */
	let pulseId = $state<string | null>(null);
	let pulse = $state(0);
	let groupEl = $state<HTMLDivElement | null>(null);

	/** The starting line: a fixed one when given, else nothing picked. */
	function startLine(): string | null {
		return initial;
	}

	function announce(message: string) {
		announcement = message;
	}

	function indexOf(id: string): number {
		return exercise.lines.findIndex((l) => l.id === id);
	}

	function textOf(id: string): string {
		return exercise.lines.find((l) => l.id === id)?.text ?? id;
	}

	/** Mark a line briefly after a check, off under reduced motion. */
	function pulseOn(id: string) {
		pulseId = id;
		if (prefersReducedMotion()) {
			pulse = 0;
			return;
		}
		pulse = 1;
		animateValue(1, 0, 460, (v) => (pulse = v));
	}

	/** Clear a result that a fresh pick has just made stale. */
	function clearResult() {
		result = null;
	}

	async function refocus(id: string) {
		await tick();
		groupEl?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus();
	}

	function pick(id: string) {
		clearResult();
		picked = id;
		pulseId = null;
		announce(`Line ${spotLineNumber(exercise, id)} picked: ${textOf(id)}`);
	}

	function onKey(e: KeyboardEvent, id: string) {
		const n = exercise.lines.length;
		const i = indexOf(id);
		let next = -1;
		if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % n;
		else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + n) % n;
		else if (e.key === 'Home') next = 0;
		else if (e.key === 'End') next = n - 1;
		else if (e.key === ' ' || e.key === 'Enter') {
			e.preventDefault();
			pick(id);
			return;
		} else {
			return;
		}
		e.preventDefault();
		const nextId = exercise.lines[next]!.id;
		pick(nextId);
		void refocus(nextId);
	}

	function runCheck() {
		result = exercise.check(picked);
		if (result.picked) pulseOn(result.picked);
		else pulseId = null;
		onResult?.(result);
		announce(result.pass ? `Correct. ${result.message}` : result.message);
	}

	function reset() {
		picked = initial;
		clearResult();
		pulseId = null;
		onResult?.(null);
		announce('Reset. Pick a line, then check.');
	}

	const hint = $derived(
		picked == null
			? 'Pick a line in the snippet, then Check. Arrow keys move between lines.'
			: 'Press Check to test the line you picked, or pick another.',
	);
</script>

<div class="spot">
	<p class="question"><span class="q-tag">Question</span>{exercise.question}</p>

	<p class="hint">{hint}</p>

	<div
		class="snippet"
		role="radiogroup"
		aria-label="Snippet lines. Pick the one the question points at."
		bind:this={groupEl}
	>
		{#each exercise.lines as line, i (line.id)}
			{@const isPicked = picked === line.id}
			<button
				type="button"
				class="line"
				class:picked={isPicked}
				style="--pulse: {pulseId === line.id ? pulse : 0}"
				role="radio"
				aria-checked={isPicked}
				data-id={line.id}
				tabindex={isPicked || (picked == null && i === 0) ? 0 : -1}
				onclick={() => pick(line.id)}
				onkeydown={(e) => onKey(e, line.id)}
			>
				<span class="num tabular" aria-hidden="true">{i + 1}</span>
				<code class="code">{line.text}</code>
			</button>
		{/each}
	</div>

	<div class="controls">
		<button type="button" class="check" onclick={runCheck}>Check</button>
		<button type="button" onclick={reset}>Reset</button>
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
	.spot {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.question {
		margin: 0;
		font-size: 0.9rem;
		color: var(--ink);
		max-width: 44rem;
	}
	.q-tag {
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

	.snippet {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		max-width: 46rem;
		padding: 0.4rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
	}
	.line {
		display: flex;
		align-items: flex-start;
		gap: 0.7rem;
		width: 100%;
		text-align: left;
		border: 1px solid transparent;
		border-radius: 6px;
		background: none;
		color: var(--ink);
		font: inherit;
		padding: 0.35rem 0.5rem;
		cursor: pointer;
		box-shadow: 0 0 0 calc(var(--pulse, 0) * 3px)
			color-mix(in oklab, var(--signal) 22%, transparent);
	}
	.line:hover {
		border-color: var(--hairline-strong);
	}
	.line.picked {
		border-color: var(--signal);
		background: color-mix(in oklab, var(--signal) 12%, var(--die));
	}
	.num {
		flex: none;
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--steel);
		min-width: 1.3rem;
		text-align: right;
		padding-top: 0.12rem;
	}
	.line.picked .num {
		color: var(--signal);
	}
	.code {
		font-family: var(--font-data);
		font-size: 0.82rem;
		line-height: 1.5;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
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
		max-width: 46rem;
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
</style>
