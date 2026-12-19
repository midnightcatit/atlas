<script lang="ts">
	/**
	 * The fullscreen trace row. A map's trace control lives below the canvas, so
	 * it falls outside the fullscreen element and disappears when the map goes
	 * fullscreen. This is a minimal second control, drawn inside the canvas and
	 * shown only in fullscreen: a single row of icon buttons (back, play or pause,
	 * forward, reset) and the step counter, no labels.
	 *
	 * It does not own the walk. It calls the actions the trace map exports, so
	 * there is one timer and one walk, not two, and it reads the same playing
	 * state. Its keyboard, its polite live region and the reduced motion match the
	 * trace map, whose own control the map retires while the map is fullscreen.
	 */
	let {
		index,
		last,
		playing,
		label,
		current,
		ontoggle,
		onstep,
		ongoTo,
	}: {
		index: number;
		last: number;
		playing: boolean;
		/** Accessible name for the control group. */
		label: string;
		/** The current step, announced in the live region. */
		current?: { title: string; detail: string };
		ontoggle: () => void;
		onstep: (delta: number) => void;
		ongoTo: (i: number) => void;
	} = $props();

	function onKeydown(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		// Buttons handle Enter and Space themselves.
		if (target?.closest('button')) return;
		if (e.key === ' ' || e.key === 'Spacebar') {
			e.preventDefault();
			ontoggle();
			return;
		}
		if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
			e.preventDefault();
			onstep(1);
		} else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
			e.preventDefault();
			onstep(-1);
		} else if (e.key === 'Home') {
			e.preventDefault();
			ongoTo(0);
		} else if (e.key === 'End') {
			e.preventDefault();
			ongoTo(last);
		}
	}
</script>

<div class="trace-mini" role="toolbar" aria-label={label} tabindex="0" onkeydown={onKeydown}>
	<button
		type="button"
		aria-label="Back a step"
		title="Back a step"
		onclick={() => onstep(-1)}
		disabled={index === 0}
	>
		<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
	</button>
	<button
		type="button"
		aria-label={playing ? 'Pause' : 'Play'}
		title={playing ? 'Pause' : 'Play'}
		aria-pressed={playing}
		onclick={ontoggle}
	>
		{#if playing}
			<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="5" width="3.2" height="14" rx="1" /><rect x="13.8" y="5" width="3.2" height="14" rx="1" /></svg>
		{:else}
			<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20" /></svg>
		{/if}
	</button>
	<button
		type="button"
		aria-label="Step forward"
		title="Step forward"
		onclick={() => onstep(1)}
		disabled={index === last}
	>
		<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>
	</button>
	<button type="button" aria-label="Reset" title="Reset" onclick={() => ongoTo(0)}>
		<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg>
	</button>
	<span class="count tabular">{index + 1} / {last + 1}</span>
	<p class="sr-only" aria-live="polite">
		{#if current}{index + 1} of {last + 1}. {current.title}. {current.detail}{/if}
	</p>
</div>

<style>
	.trace-mini {
		display: flex;
		align-items: center;
		gap: 2px;
		height: 28px;
		padding: 0 4px;
		border: 1px solid var(--g-hairline);
		border-radius: 999px;
		background: color-mix(in oklab, var(--g-surface) 92%, transparent);
		backdrop-filter: blur(4px);
		box-shadow: 0 4px 14px rgba(15, 18, 24, 0.1);
		color: var(--g-ink);
	}
	.trace-mini button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: none;
		color: inherit;
		cursor: pointer;
	}
	.trace-mini button:not(:disabled):hover {
		background: color-mix(in oklab, var(--g-ink) 10%, transparent);
		color: var(--signal);
	}
	.trace-mini button:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	.trace-mini .count {
		padding: 0 7px 0 4px;
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--g-note);
		white-space: nowrap;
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
