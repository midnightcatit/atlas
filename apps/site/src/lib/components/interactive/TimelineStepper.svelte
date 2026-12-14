<script lang="ts">
	import { browser } from '$app/environment';
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion } from './motion';

	/**
	 * The timeline stepper primitive. A sequence of steps you can play, pause, and
	 * step through, with the current step shown and its detail. This is how anything
	 * that happens in order is taught: a request, a handshake, a pipeline, a sort.
	 */
	export interface Step {
		label: string;
		detail: string;
	}

	let { steps, stepMs = 1100 }: { steps: Step[]; stepMs?: number } = $props();

	let i = $state(0);
	let playing = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;

	function stop() {
		if (timer) clearInterval(timer);
		timer = null;
		playing = false;
	}
	function play() {
		if (prefersReducedMotion()) {
			i = steps.length - 1;
			return;
		}
		stop();
		playing = true;
		if (i >= steps.length - 1) i = 0;
		timer = setInterval(() => {
			if (i >= steps.length - 1) stop();
			else i += 1;
		}, stepMs);
	}
	function stepBy(d: number) {
		stop();
		i = Math.min(steps.length - 1, Math.max(0, i + d));
	}

	onDestroy(stop);
</script>

<div class="interactive">
	<ol class="steps">
		{#each steps as s, k (s.label)}
			<li class="step" class:active={k === i} class:past={k < i}>
				<span class="n tabular">{k + 1}</span>
				<span class="body">
					<span class="label">{s.label}</span>
					{#if k === i}<span class="detail">{s.detail}</span>{/if}
				</span>
			</li>
		{/each}
	</ol>

	<div class="controls">
		<button type="button" onclick={() => stepBy(-1)} disabled={i === 0}>Back</button>
		<button type="button" onclick={playing ? stop : play}>{playing ? 'Pause' : 'Play'}</button>
		<button type="button" onclick={() => stepBy(1)} disabled={i === steps.length - 1}>Step</button>
		<span class="count tabular">{i + 1}/{steps.length}</span>
	</div>
</div>

<style>
	.steps {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.step {
		display: flex;
		gap: 0.7rem;
		align-items: baseline;
		padding: 0.35rem 0;
		border-left: 2px solid var(--hairline);
		padding-left: 0.8rem;
		opacity: 0.5;
	}
	.step.past {
		opacity: 0.85;
	}
	.step.active {
		opacity: 1;
		border-left-color: var(--signal);
	}
	.n {
		font-size: 0.75rem;
		color: var(--steel);
	}
	.body {
		display: flex;
		flex-direction: column;
	}
	.label {
		font-family: var(--font-display);
		font-size: 0.92rem;
		font-weight: 600;
	}
	.detail {
		font-size: 0.85rem;
		color: var(--steel);
		margin-top: 0.1rem;
	}
	.controls {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin-top: 0.7rem;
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
</style>
