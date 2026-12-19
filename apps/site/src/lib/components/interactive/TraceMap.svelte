<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion } from './motion';
	import { traceStepKey } from './traceStepKey';

	/**
	 * The trace map primitive. A sequence of steps you play, pause, step, and scrub
	 * through, with the current step's title, detail, and state shown below the map.
	 * This is how anything that unfolds in order is walked through: a lookup that
	 * drops a level, a percentile walk up a distribution, a state machine's run. The
	 * primitive carries no subject matter: a step's `state` is either a short label or
	 * a snippet the caller supplies.
	 */
	export interface TraceStep {
		/** A stable, unique key for the step. Omit it to fall back to the index. */
		id?: string;
		title: string;
		detail: string;
		/** A short label for the step's state, or a snippet that draws it. */
		state?: string | Snippet;
	}

	let {
		steps,
		index = $bindable(0),
		playing = $bindable(false),
		stepMs = 1400,
		label = 'Trace',
		onstep,
	}: {
		steps: TraceStep[];
		/** The current step, bindable so a caller can read or set it. */
		index?: number;
		/** Whether the walk is playing, bindable so a caller can read it or drive
		 *  it from a second control. */
		playing?: boolean;
		/** Dwell per step while playing, in milliseconds. */
		stepMs?: number;
		/** Accessible name for the control group. */
		label?: string;
		/** Called whenever the step changes from a reader action, so a map can
		 *  follow it. Not called for the initial step. */
		onstep?: (index: number) => void;
	} = $props();

	let timer: ReturnType<typeof setInterval> | null = null;

	const last = $derived(Math.max(0, steps.length - 1));
	const current = $derived(steps[index]);

	function stop() {
		if (timer) clearInterval(timer);
		timer = null;
		playing = false;
	}

	function play() {
		// Reduced motion: no autoplay. Show the end state instead.
		if (prefersReducedMotion()) {
			index = last;
			onstep?.(index);
			return;
		}
		stop();
		playing = true;
		if (index >= last) {
			index = 0;
			onstep?.(index);
		}
		timer = setInterval(() => {
			if (index >= last) stop();
			else {
				index += 1;
				onstep?.(index);
			}
		}, stepMs);
	}

	/**
	 * The play, step and reset actions are exported so a second control can drive
	 * the same player. The fullscreen trace row is one such control: it calls
	 * these so there is a single timer and a single walk, not two.
	 */
	export function toggle() {
		if (playing) stop();
		else play();
	}

	export function stepBy(delta: number) {
		stop();
		index = Math.min(last, Math.max(0, index + delta));
		onstep?.(index);
	}

	export function goTo(i: number) {
		stop();
		index = Math.min(last, Math.max(0, i));
		onstep?.(index);
	}

	function onKeydown(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		// Buttons handle Enter and Space themselves.
		if (target?.closest('button')) return;
		if (e.key === ' ' || e.key === 'Spacebar') {
			e.preventDefault();
			toggle();
			return;
		}
		// The scrubber uses the arrow keys itself.
		if (target?.closest('input')) return;
		if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
			e.preventDefault();
			stepBy(1);
		} else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
			e.preventDefault();
			stepBy(-1);
		} else if (e.key === 'Home') {
			e.preventDefault();
			goTo(0);
		} else if (e.key === 'End') {
			e.preventDefault();
			goTo(last);
		}
	}

	onDestroy(stop);
</script>

<div
	class="tracemap"
	role="toolbar"
	aria-label={label}
	tabindex="0"
	onkeydown={onKeydown}
>
	<ol class="map">
		{#each steps as s, i (traceStepKey(s, i))}
			<li>
				<button
					type="button"
					class="node"
					class:active={i === index}
					class:past={i < index}
					aria-current={i === index ? 'step' : undefined}
					onclick={() => goTo(i)}
				>
					<span class="dot"></span>
					<span class="n tabular">{i + 1}</span>
				</button>
			</li>
		{/each}
	</ol>

	<div class="stage" aria-live="polite">
		{#if current}
			<p class="step-title">{current.title}</p>
			<p class="step-detail">{current.detail}</p>
			{#if current.state !== undefined}
				<div class="state">
					{#if typeof current.state === 'string'}
						<span class="state-chip tabular">{current.state}</span>
					{:else}
						{@render current.state()}
					{/if}
				</div>
			{/if}
		{/if}
	</div>

	<label class="scrub">
		<span class="sr-only">Step</span>
		<input
			type="range"
			min="0"
			max={last}
			step="1"
			value={index}
			oninput={(e) => goTo(e.currentTarget.valueAsNumber)}
		/>
	</label>

	<div class="controls">
		<button type="button" onclick={() => stepBy(-1)} disabled={index === 0}>Back</button>
		<button type="button" onclick={toggle} aria-pressed={playing}>
			{playing ? 'Pause' : 'Play'}
		</button>
		<button type="button" onclick={() => stepBy(1)} disabled={index === last}>Step</button>
		<button type="button" onclick={() => goTo(0)}>Reset</button>
		<span class="count tabular">{index + 1}/{steps.length}</span>
	</div>
</div>

<style>
	.tracemap {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.map {
		display: flex;
		align-items: flex-start;
		gap: 0;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.map li {
		flex: 1;
		position: relative;
	}
	.map li::before {
		content: '';
		position: absolute;
		top: 0.55rem;
		left: 0;
		right: 0;
		height: 2px;
		background: var(--hairline);
	}
	.map li:first-child::before {
		left: 50%;
	}
	.map li:last-child::before {
		right: 50%;
	}
	.node {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		width: 100%;
		border: none;
		background: none;
		cursor: pointer;
		padding: 0;
		color: var(--steel);
	}
	.dot {
		width: 0.75rem;
		height: 0.75rem;
		border-radius: 50%;
		background: var(--sunken);
		border: 2px solid var(--hairline-strong);
		box-sizing: border-box;
	}
	.node.past .dot {
		background: var(--steel);
		border-color: var(--steel);
	}
	.node.active .dot {
		background: var(--signal);
		border-color: var(--signal);
		box-shadow: 0 0 0 4px color-mix(in oklab, var(--signal) 25%, transparent);
	}
	.n {
		font-size: 0.68rem;
	}
	.node.active .n {
		color: var(--ink);
	}
	.stage {
		min-height: 6.5rem;
		padding: 0.7rem 0.85rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
	}
	.step-title {
		margin: 0;
		font-family: var(--font-display);
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--ink);
	}
	.step-detail {
		margin: 0.2rem 0 0;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.state {
		margin-top: 0.55rem;
	}
	.state-chip {
		display: inline-block;
		font-size: 0.82rem;
		color: var(--copper);
		border: 1px solid color-mix(in oklab, var(--copper) 45%, transparent);
		border-radius: 999px;
		padding: 0.15rem 0.7rem;
	}
	.scrub {
		display: block;
	}
	.scrub input {
		width: 100%;
		accent-color: var(--signal);
	}
	.controls {
		display: flex;
		align-items: center;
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
	.controls button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.controls button:not(:disabled):hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.count {
		margin-left: auto;
		font-size: 0.8rem;
		color: var(--steel);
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
