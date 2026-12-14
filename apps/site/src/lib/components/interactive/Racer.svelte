<script lang="ts">
	import { animateValue, prefersReducedMotion } from './motion';

	/**
	 * The racer primitive. Two or more agents move across the same distance at
	 * different speeds, and you watch who arrives first and by how much. This is how
	 * a scale becomes visceral: light against a signal, a cache against DRAM, a
	 * network round trip against a disk read.
	 */
	export interface Agent {
		label: string;
		/** Units of `distance` covered per `unitLabel` of time. */
		speed: number;
		color: string;
	}

	let {
		distance,
		unitLabel = 'units',
		agents,
		formatSpeed = (s: number) => `${s} ${unitLabel}/s`,
		formatTime = (t: number) => `${t.toFixed(t < 10 ? 2 : 0)} s`,
		raceMs = 4200,
	}: {
		distance: number;
		unitLabel?: string;
		agents: Agent[];
		formatSpeed?: (s: number) => string;
		formatTime?: (t: number) => string;
		raceMs?: number;
	} = $props();

	const times = $derived(agents.map((a) => distance / a.speed));
	const maxTime = $derived(Math.max(...times));

	let t = $state(0);
	let playing = $state(false);
	let cancel: (() => void) | null = null;
	const elapsed = $derived(t * maxTime);

	function play() {
		if (prefersReducedMotion()) {
			t = 1;
			return;
		}
		cancel?.();
		playing = true;
		cancel = animateValue(0, 1, raceMs, (v) => (t = v), () => (playing = false));
	}
	function stop() {
		cancel?.();
		cancel = null;
		playing = false;
	}
	function reset() {
		stop();
		t = 0;
	}
</script>

<div class="interactive">
	{#each agents as a (a.label)}
		{@const finish = distance / a.speed}
		{@const pos = Math.min(1, (elapsed * a.speed) / distance)}
		<div class="row">
			<span class="label">{a.label}</span>
			<div class="track">
				<span class="dot" class:done={elapsed >= finish} style={`left: ${pos * 100}%; background: ${a.color}`}></span>
			</div>
			<span class="time tabular">{formatTime(finish)}</span>
		</div>
	{/each}

	<div class="readout-row">
		<span>Elapsed: <b class="tabular">{formatTime(elapsed)}</b></span>
		<span>Distance: <b class="tabular">{distance} {unitLabel}</b></span>
	</div>

	<div class="controls">
		<button type="button" onclick={playing ? stop : play}>{playing ? 'Pause' : 'Race'}</button>
		<button type="button" onclick={reset}>Reset</button>
	</div>
</div>

<style>
	.row {
		display: grid;
		grid-template-columns: 9rem 1fr 4.5rem;
		align-items: center;
		gap: 0.6rem;
		margin: 0.45rem 0;
	}
	.label {
		font-size: 0.85rem;
	}
	.track {
		position: relative;
		height: 6px;
		border-radius: 999px;
		background: var(--sunken);
	}
	.dot {
		position: absolute;
		top: 50%;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		transform: translateY(-50%);
		border: 2px solid var(--die);
	}
	.dot.done {
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--signal) 30%, transparent);
	}
	.time {
		text-align: right;
		font-size: 0.82rem;
		color: var(--steel);
	}
	.controls {
		display: flex;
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
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
</style>
