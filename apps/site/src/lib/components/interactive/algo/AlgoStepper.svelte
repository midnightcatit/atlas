<script lang="ts">
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion } from '../motion';
	import AlgoView from './AlgoView.svelte';
	import { assignIds } from './identity';
	import type { AlgoPreset } from './core';

	/**
	 * The stepper player. It turns a preset's pure frames into a play, pause, and
	 * step walk, shows the running comparison and move counts, and names the
	 * invariant the highlighted region stands for. It carries no subject matter:
	 * the frames come from the generator, and this only drives and reads them.
	 * Each value is given a stable id, so the view can slide a swap rather than
	 * reprint it.
	 */
	let { preset }: { preset: AlgoPreset } = $props();

	// The dwell per step, matching the structure builder: long enough that a
	// comparison reads and a swap's travel settles well inside it.
	const STEP_MS = 780;

	// The preset is a constant per figure, so the frames settle on the first run.
	const frames = $derived(preset.run(preset.input, preset.target));
	const ids = $derived(assignIds(frames));
	const last = $derived(frames.length - 1);

	let index = $state(0);
	let playing = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;

	const frame = $derived(frames[Math.min(index, last)]!);
	const frameIds = $derived(ids[Math.min(index, last)] ?? []);

	function stop() {
		if (timer) clearInterval(timer);
		timer = null;
		playing = false;
	}
	function play() {
		// Reduced motion: no autoplay. Show the end state instead.
		if (prefersReducedMotion()) {
			stop();
			index = last;
			return;
		}
		stop();
		playing = true;
		if (index >= last) index = 0;
		timer = setInterval(() => {
			if (index >= last) stop();
			else index += 1;
		}, STEP_MS);
	}
	function toggle() {
		if (playing) stop();
		else play();
	}
	function stepBy(d: number) {
		stop();
		index = Math.min(last, Math.max(0, index + d));
	}
	function reset() {
		stop();
		index = 0;
	}
	function onKey(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		if (target?.closest('button, input')) return;
		if (e.key === ' ' || e.key === 'Spacebar') {
			e.preventDefault();
			toggle();
		} else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
			e.preventDefault();
			stepBy(1);
		} else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
			e.preventDefault();
			stepBy(-1);
		} else if (e.key === 'Home') {
			e.preventDefault();
			reset();
		} else if (e.key === 'End') {
			e.preventDefault();
			stepBy(last);
		}
	}
	onDestroy(stop);
</script>

<div class="stepper">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>{preset.title}</h3>
		<p class="lede">{preset.lede}</p>
	</div>

	<div class="stage">
		<AlgoView {frame} ids={frameIds} kind={preset.kind} target={preset.target} />
	</div>

	<div class="readout" aria-live="polite">
		<div class="counters">
			<span><b class="tabular">{frame.comparisons}</b> comparisons</span>
			{#if preset.kind === 'sort'}
				<span><b class="tabular">{frame.swaps}</b> {preset.moveLabel}</span>
			{/if}
		</div>
		<p class="step">{frame.title}</p>
		<p class="detail">{frame.detail}</p>
	</div>

	<div class="legend">
		<span class="key"><i class="sw compare"></i>compare</span>
		{#if preset.kind === 'sort'}
			<span class="key"><i class="sw move"></i>{preset.moveLabel}</span>
		{/if}
		<span class="key"><i class="sw locked"></i>{preset.invariant}</span>
	</div>

	<div class="controls" role="toolbar" aria-label="Play controls" tabindex="0" onkeydown={onKey}>
		<button type="button" onclick={() => stepBy(-1)} disabled={index === 0}>Back</button>
		<button type="button" onclick={toggle} aria-pressed={playing}>{playing ? 'Pause' : 'Play'}</button>
		<button type="button" onclick={() => stepBy(1)} disabled={index === last}>Step</button>
		<button type="button" onclick={reset}>Reset</button>
		<span class="count tabular">{index + 1}/{frames.length}</span>
	</div>
</div>

<style>
	.stepper {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 46rem;
	}

	.stage {
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		padding: 0.8rem;
		overflow: hidden;
	}

	.readout {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.counters {
		display: flex;
		gap: 1.1rem;
		font-size: 0.8rem;
		color: var(--steel);
	}
	.counters b {
		color: var(--ink);
	}
	.step {
		margin: 0;
		font-family: var(--font-display);
		font-size: 0.92rem;
		font-weight: 600;
		color: var(--signal);
	}
	.detail {
		margin: 0;
		font-size: 0.85rem;
		color: var(--steel);
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1rem;
		font-size: 0.76rem;
		color: var(--steel);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
	.sw {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 3px;
		border: 1px solid var(--hairline-strong);
	}
	.sw.compare {
		border-color: var(--signal);
		background: color-mix(in oklab, var(--signal) 30%, transparent);
	}
	.sw.move {
		border-color: var(--copper);
		background: color-mix(in oklab, var(--copper) 30%, transparent);
	}
	.sw.locked {
		border-color: color-mix(in oklab, var(--chart-4) 60%, var(--hairline-strong));
		background: color-mix(in oklab, var(--chart-4) 25%, transparent);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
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
	button:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 2px;
	}
</style>
