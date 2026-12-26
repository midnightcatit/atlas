<script lang="ts">
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion } from '../motion';
	import GraphStage from './GraphStage.svelte';
	import VerdictPanel from './VerdictPanel.svelte';
	import { applyOperation, cloneState, describeGraph, operationLabel, type GraphSpec, type GraphState, type Operation, type OperationKind } from './model';
	import { playFrames, verdict, type GraphVerdict } from './verdict';
	import { operationSteps, type OperationStep } from './operations';
	import { STEP_MS, SETTLE_MS } from './pacing';
	import type { BuilderPreset } from './presets';

	/**
	 * The graph builder: one interactive with two modes and a live verdict. Play
	 * steps a scripted sequence of operations as an animation, like the other
	 * primitives. Build is free play: the reader adds and removes vertices and
	 * edges, flips the graph between directed and undirected or weighted and
	 * unweighted, and the verdict panel answers each move with possible or not,
	 * why, the cost, and whether a traversal can still reach every vertex. There is
	 * no goal to reach; the verdict is the point.
	 *
	 * The reasoning lives in the pure verdict core, so this component only renders
	 * a graph and reads a verdict.
	 */
	let { preset }: { preset: BuilderPreset } = $props();

	// The dwell per frame and the short pause before the first one, matched to the
	// structure builder. A build plays one frame at a time so the change is seen,
	// and reduced motion lands the graph at once with no tween.
	let mode = $state<'play' | 'build'>('play');

	// ---- Play: step the scripted operations. ----
	const frames = $derived(playFrames(preset.spec, preset.initial, preset.play));
	let index = $state(0);
	let playing = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;
	const last = $derived(Math.max(0, frames.length - 1));
	const frame = $derived(frames[Math.min(index, last)]);

	function stop() {
		if (timer) clearInterval(timer);
		timer = null;
		playing = false;
	}
	function play() {
		// Reduced motion: no autoplay. Show the end state instead.
		if (prefersReducedMotion()) {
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
	function resetPlay() {
		stop();
		index = 0;
	}
	function onPlayKey(e: KeyboardEvent) {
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
			resetPlay();
		} else if (e.key === 'End') {
			e.preventDefault();
			stepBy(last);
		}
	}
	onDestroy(() => {
		stop();
		stopBuildAnim();
	});

	// ---- Build: free play with a live verdict. ----
	// The reads of `preset` are wrapped in functions so the starting values are
	// taken once, at mount, rather than tracked as they change.
	function freshSpec(): GraphSpec {
		return { ...preset.spec };
	}
	function freshState(): GraphState {
		return cloneState(preset.initial);
	}
	function firstVertex(): string {
		return preset.initial.vertices[0] ?? '';
	}
	function secondVertex(): string {
		return preset.initial.vertices[1] ?? preset.initial.vertices[0] ?? '';
	}

	let buildSpec = $state<GraphSpec>(freshSpec());
	let buildState = $state<GraphState>(freshState());
	let opKind = $state<OperationKind>('addEdge');
	let vertexLabel = $state('');
	let fromSel = $state(firstVertex());
	let toSel = $state(secondVertex());
	let weight = $state(1);
	let lastResult = $state<GraphVerdict | null>(null);
	let announcement = $state('');

	// ---- Build animation: an applied edit plays its frames, then lands. ----
	let animFrames = $state<OperationStep[]>([]);
	let animIndex = $state(0);
	let animating = $state(false);
	let animLabel = $state('');
	let animTimer: ReturnType<typeof setTimeout> | null = null;
	let animOp: Operation | null = null;
	let animVerdict: GraphVerdict | null = null;
	const animFrame = $derived(
		animating && animFrames.length ? animFrames[Math.min(animIndex, animFrames.length - 1)]! : null,
	);

	const opKinds = $derived<OperationKind[]>(
		buildSpec.weighted
			? ['addVertex', 'removeVertex', 'addEdge', 'removeEdge', 'setWeight']
			: ['addVertex', 'removeVertex', 'addEdge', 'removeEdge'],
	);
	// If the reader flips the graph to unweighted while "setWeight" is picked,
	// fall back to adding an edge rather than leaving a hidden operation selected.
	const activeOpKind = $derived<OperationKind>(opKinds.includes(opKind) ? opKind : 'addEdge');

	// Keep the picks valid as vertices come and go, without an effect that writes
	// back into state.
	const from = $derived(buildState.vertices.includes(fromSel) ? fromSel : (buildState.vertices[0] ?? ''));
	const to = $derived(
		buildState.vertices.includes(toSel) ? toSel : (buildState.vertices[1] ?? buildState.vertices[0] ?? ''),
	);

	const pendingOp = $derived.by<Operation>(() => {
		if (activeOpKind === 'addVertex') return { kind: 'addVertex', vertex: vertexLabel.trim() || undefined };
		if (activeOpKind === 'removeVertex') return { kind: 'removeVertex', vertex: from };
		if (activeOpKind === 'addEdge') return { kind: 'addEdge', from, to, weight };
		if (activeOpKind === 'removeEdge') return { kind: 'removeEdge', from, to };
		return { kind: 'setWeight', from, to, weight };
	});

	const liveVerdict = $derived(verdict(buildSpec, buildState, pendingOp));
	const pendingFocus = $derived(
		[pendingOp.vertex, pendingOp.from, pendingOp.to].filter(
			(x): x is string => typeof x === 'string' && buildState.vertices.includes(x),
		),
	);

	function announce(message: string) {
		announcement = message;
	}

	function stopBuildAnim() {
		if (animTimer) clearTimeout(animTimer);
		animTimer = null;
		animating = false;
		animFrames = [];
		animIndex = 0;
		animLabel = '';
		animOp = null;
		animVerdict = null;
	}

	// Play one edit's frames in order, then leave the final state. The edit is not
	// committed until the frames finish. Under reduced motion there is no tween
	// and no delay: the graph lands at once.
	function runOperation(op: Operation, v: GraphVerdict) {
		lastResult = v;
		if (!v.valid) {
			announce(`${operationLabel(op)}: not possible. ${v.why}`);
			return;
		}
		const steps = operationSteps(buildSpec, buildState, op);
		if (prefersReducedMotion() || steps.length === 0) {
			buildState = applyOperation(buildSpec, buildState, op);
			announce(`${operationLabel(op)}: valid, ${v.cost}.`);
			return;
		}
		stopBuildAnim();
		animFrames = steps;
		animIndex = 0;
		animating = true;
		animLabel = operationLabel(op);
		animOp = op;
		animVerdict = v;
		announce(steps[0]!.title);
		animTimer = setTimeout(advanceBuild, SETTLE_MS);
	}

	function advanceBuild() {
		const steps = animFrames;
		const op = animOp;
		const v = animVerdict;
		if (steps.length === 0 || !op || !v) {
			stopBuildAnim();
			return;
		}
		if (animIndex >= steps.length - 1) {
			buildState = applyOperation(buildSpec, buildState, op);
			announce(`${operationLabel(op)}: valid, ${v.cost}.`);
			stopBuildAnim();
			return;
		}
		animIndex += 1;
		announce(steps[animIndex]!.title);
		animTimer = setTimeout(advanceBuild, STEP_MS);
	}

	function apply() {
		if (animating) return;
		const op = pendingOp;
		runOperation(op, verdict(buildSpec, buildState, op));
	}

	function resetBuild() {
		stopBuildAnim();
		buildSpec = freshSpec();
		buildState = freshState();
		opKind = 'addEdge';
		vertexLabel = '';
		fromSel = firstVertex();
		toSel = secondVertex();
		weight = 1;
		lastResult = null;
		announce('Reset to the starting graph.');
	}

	function setMode(next: 'play' | 'build') {
		stop();
		stopBuildAnim();
		mode = next;
	}
</script>

<div class="builder">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>{preset.title}</h3>
		<p class="lede">{preset.lede}</p>
	</div>

	<div class="modes" role="group" aria-label="Mode">
		<button type="button" class:active={mode === 'play'} aria-pressed={mode === 'play'} onclick={() => setMode('play')}>Play</button>
		<button type="button" class:active={mode === 'build'} aria-pressed={mode === 'build'} onclick={() => setMode('build')}>Build</button>
	</div>

	{#if mode === 'play'}
		<div class="stage">
			{#if frame}
				<GraphStage
					vertices={frame.state.vertices}
					edges={frame.state.edges}
					spec={preset.spec}
					focus={frame.focus}
					graphKey="play"
					label={describeGraph(frame.state, preset.spec)}
				/>
			{/if}
		</div>

		{#if frame}
			<div class="readout">
				<span class="op">{operationLabel(frame.op)}</span>
			</div>
			<VerdictPanel verdict={frame.verdict} label="This operation" />
		{/if}

		<div class="controls" role="toolbar" aria-label="Play controls" tabindex="0" onkeydown={onPlayKey}>
			<button type="button" onclick={() => stepBy(-1)} disabled={index === 0}>Back</button>
			<button type="button" onclick={toggle} aria-pressed={playing}>{playing ? 'Pause' : 'Play'}</button>
			<button type="button" onclick={() => stepBy(1)} disabled={index === last}>Step</button>
			<button type="button" onclick={resetPlay}>Reset</button>
			<span class="count tabular">{index + 1}/{frames.length}</span>
		</div>
	{:else}
		<div class="stage">
			<GraphStage
				vertices={animFrame ? animFrame.state.vertices : buildState.vertices}
				edges={animFrame ? animFrame.state.edges : buildState.edges}
				spec={buildSpec}
				focus={animFrame ? animFrame.focus : pendingFocus}
				active={animFrame ? animFrame.active : []}
				chosen={animFrame ? animFrame.chosen : []}
				graphKey="build"
				label={describeGraph(animFrame ? animFrame.state : buildState, buildSpec)}
			/>
		</div>

		{#if animFrame}
			<div class="readout">
				<span class="op">{animLabel}</span>
				<span class="step">{animFrame.title}</span>
			</div>
			<p class="detail">{animFrame.detail}</p>
		{/if}

		<div class="settings">
			<label class="toggle">
				<input type="checkbox" bind:checked={buildSpec.directed} disabled={animating} />
				<span>directed</span>
			</label>
			<label class="toggle">
				<input type="checkbox" bind:checked={buildSpec.weighted} disabled={animating} />
				<span>weighted</span>
			</label>
		</div>

		<div class="composer">
			<div class="ops" role="group" aria-label="Operation">
				{#each opKinds as kind (kind)}
					<button type="button" class:active={activeOpKind === kind} aria-pressed={activeOpKind === kind} disabled={animating} onclick={() => (opKind = kind)}>
						{kind}
					</button>
				{/each}
			</div>

			<div class="fields">
				{#if activeOpKind === 'addVertex'}
					<label class="field">
						<span>name</span>
						<input class="text" type="text" maxlength="6" placeholder="next letter" bind:value={vertexLabel} />
					</label>
				{:else if activeOpKind === 'removeVertex'}
					<label class="field">
						<span>vertex</span>
						<select value={from} onchange={(e) => (fromSel = e.currentTarget.value)}>
							{#each buildState.vertices as v (v)}<option value={v}>{v}</option>{/each}
						</select>
					</label>
				{:else}
					<label class="field">
						<span>from</span>
						<select value={from} onchange={(e) => (fromSel = e.currentTarget.value)}>
							{#each buildState.vertices as v (v)}<option value={v}>{v}</option>{/each}
						</select>
					</label>
					<label class="field">
						<span>to</span>
						<select value={to} onchange={(e) => (toSel = e.currentTarget.value)}>
							{#each buildState.vertices as v (v)}<option value={v}>{v}</option>{/each}
						</select>
					</label>
					{#if activeOpKind === 'addEdge' || activeOpKind === 'setWeight'}
						{#if buildSpec.weighted}
							<label class="field">
								<span>weight</span>
								<input class="num tabular" type="number" min="0" step="1" bind:value={weight} />
							</label>
						{/if}
					{/if}
				{/if}
			</div>
		</div>

		<VerdictPanel verdict={liveVerdict} label="This operation" />
		{#if lastResult}
			<VerdictPanel verdict={lastResult} label="Last applied" />
		{/if}

		<div class="controls">
			<button type="button" onclick={apply} disabled={animating}>Apply</button>
			<button type="button" onclick={resetBuild}>Reset</button>
		</div>
	{/if}

	<p class="sr-only" aria-live="polite">{announcement}</p>
</div>

<style>
	.builder {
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

	.modes {
		display: inline-flex;
		gap: 0.3rem;
	}
	.modes button,
	.ops button,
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
	.modes button:hover,
	.ops button:not(:disabled):hover,
	.controls button:not(:disabled):hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.modes button.active,
	.ops button.active {
		border-color: var(--signal);
		color: var(--signal);
		background: color-mix(in oklab, var(--signal) 10%, var(--die));
	}
	.ops button:disabled,
	.controls button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.stage {
		overflow: hidden;
	}

	.readout {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		flex-wrap: wrap;
	}
	.op {
		font-size: 0.82rem;
		color: var(--steel);
	}
	.step {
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

	.settings {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem;
	}
	.toggle {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.8rem;
		color: var(--steel);
	}
	.toggle input {
		accent-color: var(--signal);
	}

	.composer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}
	.ops {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}
	.field {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.78rem;
		color: var(--steel);
	}
	.field input,
	.field select {
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.25rem 0.4rem;
	}
	.field .text {
		width: 6rem;
	}
	.field .num {
		width: 4rem;
	}
	.field input:focus-visible,
	.field select:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 1px;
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
