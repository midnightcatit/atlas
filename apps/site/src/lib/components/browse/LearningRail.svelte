<script lang="ts">
	/**
	 * The learning-order rail: three presets that write to the difficulty facet,
	 * so a reader who is lost gets a direct path and then sees what the preset
	 * did in the facets beside it.
	 */
	import type { Preset } from './types';

	let {
		active,
		onPreset,
	}: {
		active: Preset | null;
		onPreset: (preset: Preset) => void;
	} = $props();

	const presets: { id: Preset; label: string; note: string }[] = [
		{ id: 'start', label: 'Start here', note: 'entry' },
		{ id: 'working', label: 'Working knowledge', note: 'entry and mid' },
		{ id: 'deep', label: 'Go deep', note: 'mid and senior' },
	];
</script>

<div class="rail" role="group" aria-label="Learning order">
	{#each presets as p (p.id)}
		<button
			type="button"
			class:active={active === p.id}
			aria-pressed={active === p.id}
			title={p.note}
			onclick={() => onPreset(p.id)}
		>
			<span class="label">{p.label}</span>
			<span class="note">{p.note}</span>
		</button>
	{/each}
</div>

<style>
	.rail {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.rail button {
		display: inline-flex;
		flex-direction: column;
		gap: 0.05rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		padding: 0.35rem 0.7rem;
		text-align: left;
		cursor: pointer;
	}
	.rail button:hover {
		border-color: var(--signal);
	}
	.rail button.active {
		background: var(--wash);
		border-color: var(--signal);
	}
	.label {
		font-size: 0.84rem;
		color: var(--ink);
	}
	.note {
		font-family: var(--font-data);
		font-size: 0.66rem;
		color: var(--steel);
	}
</style>
