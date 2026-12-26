<script lang="ts">
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion } from '../motion';
	import ContainerView from './ContainerView.svelte';
	import VerdictPanel from './VerdictPanel.svelte';
	import { applyOperation, operationButtonLabel, operationLabel, playFrames, stepsFor, type ContainerStep } from './model';
	import {
		heapify,
		operationKindsFor,
		takesValue,
		verdict,
		type ContainerSpec,
		type ContainerState,
		type Operation,
		type OperationKind,
		type Verdict,
	} from './verdict';
	import type { ContainerPreset } from './presets';

	/**
	 * The container builder: one interactive with two modes and a live verdict. Play
	 * steps a canonical operation as an animation, like the other primitives. Build
	 * is free play: the reader composes an operation and the verdict panel answers it
	 * with valid or not possible, why, and the cost. There is no goal to reach; the
	 * verdict is the point.
	 *
	 * The reasoning lives in the pure verdict core, so this component only renders a
	 * state and reads a verdict. The renderer is chosen by the state's kind.
	 */
	let { preset }: { preset: ContainerPreset } = $props();

	// The dwell per frame and the short pause before the first one. A single move
	// has to be seen, so a step is long enough to read (about three quarters of a
	// second) and the value's travel settles well inside it.
	const STEP_MS = 780;
	const SETTLE_MS = 320;

	let mode = $state<'play' | 'build'>('play');

	// ---- Play: step the scripted operations as an animation. ----
	const frames = $derived(playFrames(preset.spec, preset.initial, preset.play));
	let index = $state(0);
	let playing = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;
	const last = $derived(Math.max(0, frames.length - 1));
	const frame = $derived(frames[Math.min(index, last)]);

	// Announce each step as it plays, so the live region follows the frames.
	$effect(() => {
		if (mode === 'play' && frame) announce(`${operationLabel(frame.op, preset.spec)}: ${frame.title}`);
	});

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
	function cloneState(state: ContainerState): ContainerState {
		if (state.kind === 'heap') return { kind: 'heap', items: state.items.map((it) => ({ ...it })) };
		return { kind: state.kind, items: state.items.map((it) => ({ ...it })) };
	}
	// The preset is a constant per instance, so these read it once for the start.
	function freshSpec(): ContainerSpec {
		return { ...preset.spec };
	}
	function freshState(): ContainerState {
		return cloneState(preset.initial);
	}
	function freshValue(): string {
		return preset.spec.kind === 'heap' ? '5' : 'X';
	}
	function freshOpKind(): OperationKind {
		return operationKindsFor(preset.spec)[0]!;
	}

	let buildSpec = $state<ContainerSpec>(freshSpec());
	let buildState = $state<ContainerState>(freshState());
	let opKind = $state<OperationKind>(freshOpKind());
	let value = $state(freshValue());
	let lastResult = $state<Verdict | null>(null);
	let announcement = $state('');

	// ---- Build animation: an applied operation plays its frames, then lands. ----
	let animFrames = $state<ContainerStep[]>([]);
	let animIndex = $state(0);
	let animating = $state(false);
	let animLabel = $state('');
	let animTimer: ReturnType<typeof setTimeout> | null = null;
	let animOp: Operation | null = null;
	let animVerdict: Verdict | null = null;
	const animFrame = $derived(
		animating && animFrames.length ? animFrames[Math.min(animIndex, animFrames.length - 1)]! : null,
	);

	const opKinds = $derived(operationKindsFor(buildSpec));
	const needsValue = $derived(takesValue(opKind));
	const pendingOp = $derived<Operation>(needsValue ? { kind: opKind, value } : { kind: opKind });
	const liveVerdict = $derived(verdict(buildSpec, buildState, pendingOp));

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

	// Play one operation's frames in order, then leave the final state. The
	// operation is not committed until the frames finish. Under reduced motion
	// there is no tween and no delay: the state lands at once.
	function runOperation(op: Operation, v: Verdict) {
		lastResult = v;
		if (!v.valid) {
			announce(`${operationLabel(op, buildSpec)}: not possible. ${v.why}`);
			return;
		}
		const frames = stepsFor(buildSpec, buildState, op);
		if (prefersReducedMotion() || frames.length === 0) {
			buildState = applyOperation(buildSpec, buildState, op);
			announce(`${operationLabel(op, buildSpec)}: valid, ${v.cost}.`);
			return;
		}
		stopBuildAnim();
		animFrames = frames;
		animIndex = 0;
		animating = true;
		animLabel = operationLabel(op, buildSpec);
		animOp = op;
		animVerdict = v;
		announce(frames[0]!.title);
		animTimer = setTimeout(advanceBuild, SETTLE_MS);
	}

	function advanceBuild() {
		const frames = animFrames;
		const op = animOp;
		const v = animVerdict;
		if (frames.length === 0 || !op || !v) {
			stopBuildAnim();
			return;
		}
		if (animIndex >= frames.length - 1) {
			buildState = applyOperation(buildSpec, buildState, op);
			announce(`${operationLabel(op, buildSpec)}: valid, ${v.cost}.`);
			stopBuildAnim();
			return;
		}
		animIndex += 1;
		announce(frames[animIndex]!.title);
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
		opKind = operationKindsFor(buildSpec)[0]!;
		value = freshValue();
		lastResult = null;
		announce('Reset to the starting container.');
	}

	function setOrder(order: 'min' | 'max') {
		if (buildSpec.kind !== 'heap' || buildSpec.order === order) return;
		stopBuildAnim();
		buildSpec = { kind: 'heap', order };
		if (buildState.kind === 'heap') {
			const values = heapify(buildState.items.map((it) => it.value), order);
			buildState = { kind: 'heap', items: values.map((value, i) => ({ id: `h${i + 1}`, value })) };
		}
		lastResult = null;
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
		<button type="button" class:active={mode === 'play'} aria-pressed={mode === 'play'} onclick={() => setMode('play')}>
			Play
		</button>
		<button type="button" class:active={mode === 'build'} aria-pressed={mode === 'build'} onclick={() => setMode('build')}>
			Build
		</button>
	</div>

	{#if mode === 'play'}
		<div class="stage">
			{#if frame}
				<ContainerView spec={preset.spec} state={frame.state} focus={frame.focus} />
			{/if}
		</div>

		{#if frame}
			<div class="readout">
				<span class="op">{operationLabel(frame.op, preset.spec)}</span>
				<span class="step">{frame.title}</span>
			</div>
			<p class="detail">{frame.detail}</p>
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
			<ContainerView
				spec={buildSpec}
				state={animFrame ? animFrame.state : buildState}
				focus={animFrame ? animFrame.focus : []}
			/>
		</div>

		{#if animFrame}
			<div class="readout">
				<span class="op">{animLabel}</span>
				<span class="step">{animFrame.title}</span>
			</div>
			<p class="detail">{animFrame.detail}</p>
		{/if}

		{#if buildSpec.kind === 'heap'}
			<div class="settings">
				<label class="toggle">
					<input type="checkbox" checked={buildSpec.order === 'max'} onchange={(e) => setOrder(e.currentTarget.checked ? 'max' : 'min')} />
					<span>max-heap (largest at the root)</span>
				</label>
			</div>
		{/if}

		<div class="composer">
			<div class="ops" role="group" aria-label="Operation">
				{#each opKinds as kind (kind)}
					<button
						type="button"
						class:active={opKind === kind}
						aria-pressed={opKind === kind}
						disabled={animating}
						onclick={() => (opKind = kind)}
					>
						{operationButtonLabel(kind)}
					</button>
				{/each}
			</div>

			{#if needsValue}
				<label class="field">
					<span>value</span>
					<input
						class="text"
						type="text"
						inputmode={buildSpec.kind === 'heap' ? 'numeric' : 'text'}
						maxlength="8"
						bind:value
					/>
				</label>
			{/if}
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
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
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
		text-transform: capitalize;
	}
	.modes button:hover,
	.ops button:hover,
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
	.controls button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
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
		gap: 0.8rem;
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
	.field {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.78rem;
		color: var(--steel);
	}
	.field input {
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.25rem 0.4rem;
	}
	.field .text {
		width: 4.5rem;
	}
	.field input:focus-visible {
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
