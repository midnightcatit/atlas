<script lang="ts">
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion } from '../motion';
	import GraphStage from './GraphStage.svelte';
	import { STEP_MS } from './pacing';
	import { ALGORITHMS, vertexStates, type AlgorithmId, type GraphStep } from './algorithms';
	import { describeGraph } from './model';
	import { ALGORITHM_LABEL, ALGORITHM_ORDER, PATH_PRESETS } from './presets';

	/**
	 * The pathfinder: one stepper that walks any of the five graph algorithms over
	 * its own small graph. Switching the algorithm switches the graph, so the shape
	 * on screen always matches the story. Play, pause, and step move one frame at a
	 * time; the frontier, the visited set, and the running distances or keys are
	 * shown on the graph and in the readout. There is no subject matter here: the
	 * frames come from the pure generators, and this only drives and reads them.
	 */
	let algo = $state<AlgorithmId>('bfs');

	const preset = $derived(PATH_PRESETS[algo]);
	const frames = $derived(ALGORITHMS[algo](preset.spec, preset.graph, preset.start));
	const last = $derived(Math.max(0, frames.length - 1));

	let index = $state(0);
	let playing = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;

	const frame = $derived<GraphStep | undefined>(frames[Math.min(index, last)]);
	const states = $derived(frame ? vertexStates(frame) : {});
	const labels = $derived(frame?.labels ?? {});
	const chosen = $derived(frame?.chosen ?? []);
	const active = $derived(frame?.active ?? []);

	// What the badge on a vertex means, so the legend reads true for each walk.
	const NUMBER_NOTE: Partial<Record<AlgorithmId, string>> = {
		bfs: 'distances',
		dijkstra: 'distances',
		topological: 'incoming edges',
		mst: 'edge keys',
	};
	const numberNote = $derived(NUMBER_NOTE[algo] ?? null);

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
	function setAlgo(next: AlgorithmId) {
		stop();
		algo = next;
		index = 0;
	}
	function onKey(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		if (target?.closest('button, input, select')) return;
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

<div class="pathfinder">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>{preset.title}</h3>
		<p class="lede">{preset.lede}</p>
	</div>

	<div class="algos" role="group" aria-label="Algorithm">
		{#each ALGORITHM_ORDER as id (id)}
			<button type="button" class:active={algo === id} aria-pressed={algo === id} onclick={() => setAlgo(id)}>
				{ALGORITHM_LABEL[id]}
			</button>
		{/each}
	</div>

	<div class="stage">
		<GraphStage
			vertices={preset.graph.vertices}
			edges={preset.graph.edges}
			spec={preset.spec}
			{states}
			{labels}
			{chosen}
			{active}
			graphKey={algo}
			label={describeGraph(preset.graph, preset.spec)}
		/>
	</div>

	{#if frame}
		<div class="readout" aria-live="polite">
			<p class="step">{frame.title}</p>
			<p class="detail">{frame.detail}</p>
			<div class="sets">
				<span class="set"><span class="k">Frontier</span> <span class="tabular">{frame.frontier.length ? frame.frontier.join(', ') : 'empty'}</span></span>
				<span class="set"><span class="k">Visited</span> <span class="tabular">{frame.visited.length ? frame.visited.join(', ') : 'none'}</span></span>
			</div>
			{#if frame.result}
				<p class="result">{frame.result}</p>
			{/if}
		</div>
	{/if}

	<p class="caption">{preset.caption}</p>

	<div class="legend">
		<span class="key"><i class="sw frontier"></i>frontier</span>
		<span class="key"><i class="sw current"></i>current</span>
		<span class="key"><i class="sw visited"></i>visited</span>
		<span class="key"><i class="sw chosen"></i>chosen edge</span>
		{#if numberNote}<span class="key">numbers are {numberNote}</span>{/if}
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
	.pathfinder {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 46rem;
	}

	.algos {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.algos button,
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: none;
		color: var(--ink);
		font: inherit;
		font-size: 0.8rem;
		padding: 0.28rem 0.85rem;
		cursor: pointer;
	}
	.algos button:hover,
	.controls button:not(:disabled):hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.algos button.active {
		border-color: var(--signal);
		color: var(--signal);
		background: color-mix(in oklab, var(--signal) 10%, var(--die));
	}
	.controls button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.stage {
		overflow: hidden;
	}

	.readout {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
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
	.sets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.2rem;
		font-size: 0.82rem;
		color: var(--ink);
	}
	.k {
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.result {
		margin: 0.1rem 0 0;
		padding: 0.5rem 0.7rem;
		border-left: 3px solid var(--chart-4);
		background: color-mix(in oklab, var(--chart-4) 10%, var(--die));
		border-radius: 0 6px 6px 0;
		font-size: 0.86rem;
		color: var(--ink);
	}
	.caption {
		margin: 0;
		font-size: 0.83rem;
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
		border-radius: 999px;
		border: 1.5px solid var(--hairline-strong);
	}
	.sw.frontier {
		border-color: var(--signal);
		background: color-mix(in oklab, var(--signal) 30%, transparent);
	}
	.sw.current {
		border-color: var(--copper);
		background: color-mix(in oklab, var(--copper) 30%, transparent);
	}
	.sw.visited {
		border-color: var(--chart-4);
		background: color-mix(in oklab, var(--chart-4) 30%, transparent);
	}
	.sw.chosen {
		width: 1.1rem;
		height: 0;
		border: 0;
		border-top: 2.4px solid var(--signal);
		border-radius: 0;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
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
