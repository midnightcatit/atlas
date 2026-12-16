<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * The sandbox primitive. A small editable model: the reader moves one or more
	 * inputs and a live result responds. The primitive owns the layout, the controls
	 * (a range and a number for each input), a reset, and the readout list. The
	 * domain lives outside it: a `readout` function turns the current values into a
	 * list of labelled results, and an optional `canvas` snippet draws a picture of
	 * the same values. This is a primitive, so it carries no subject matter of its
	 * own.
	 */
	export interface SandboxInput {
		id: string;
		label: string;
		min: number;
		max: number;
		step: number;
		/** The value the sandbox starts at, and the one Reset restores. */
		value: number;
		unit?: string;
	}

	export interface SandboxReadout {
		label: string;
		value: string;
	}

	let {
		inputs,
		readout,
		canvas,
	}: {
		inputs: SandboxInput[];
		/** Turn the current values into the results shown under the controls. */
		readout: (values: Record<string, number>) => SandboxReadout[];
		/** Optional figure of the current values, drawn by the caller. */
		canvas?: Snippet<[Record<string, number>]>;
	} = $props();

	// The authored values are the initial state, so Reset restores exactly them.
	function initialValues(): Record<string, number> {
		return Object.fromEntries(inputs.map((i) => [i.id, i.value]));
	}

	let values = $state<Record<string, number>>(initialValues());
	const results = $derived(readout(values));

	function setValue(id: string, next: number) {
		if (Number.isNaN(next)) return;
		values = { ...values, [id]: next };
	}

	function reset() {
		values = initialValues();
	}

	function shown(input: SandboxInput): string {
		const v = values[input.id];
		return `${v}${input.unit ? ` ${input.unit}` : ''}`;
	}
</script>

<div class="sandbox">
	<div class="controls">
		{#each inputs as input (input.id)}
			{@const v = values[input.id]}
			<div class="control">
				<div class="control-head">
					<label for={`sandbox-${input.id}`}>{input.label}</label>
					<output for={`sandbox-${input.id}`} class="value tabular">{shown(input)}</output>
				</div>
				<div class="control-row">
					<input
						id={`sandbox-${input.id}`}
						class="range"
						type="range"
						min={input.min}
						max={input.max}
						step={input.step}
						value={v}
						oninput={(e) => setValue(input.id, e.currentTarget.valueAsNumber)}
					/>
					<input
						class="number tabular"
						type="number"
						inputmode="decimal"
						min={input.min}
						max={input.max}
						step={input.step}
						value={v}
						aria-label={`${input.label} value`}
						oninput={(e) => setValue(input.id, e.currentTarget.valueAsNumber)}
					/>
				</div>
			</div>
		{/each}
	</div>

	{#if canvas}
		<div class="canvas">
			{@render canvas(values)}
		</div>
	{/if}

	<div class="results" aria-live="polite">
		{#each results as r (r.label)}
			<div class="result">
				<span class="result-label">{r.label}</span>
				<span class="result-value tabular">{r.value}</span>
			</div>
		{/each}
	</div>

	<div class="foot">
		<button type="button" onclick={reset}>Reset</button>
	</div>
</div>

<style>
	.sandbox {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	.controls {
		display: grid;
		gap: 0.7rem;
	}
	.control-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.6rem;
		margin-bottom: 0.25rem;
	}
	.control-head label {
		font-family: var(--font-data);
		font-size: var(--t--1);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.value {
		font-size: 0.82rem;
		color: var(--ink);
	}
	.control-row {
		display: flex;
		align-items: center;
		gap: 0.7rem;
	}
	.range {
		flex: 1;
		min-width: 0;
		accent-color: var(--signal);
	}
	.number {
		width: 5.5rem;
		font: inherit;
		font-size: 0.85rem;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.3rem 0.4rem;
	}
	.canvas {
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		padding: 0.5rem;
	}
	.results {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.8rem;
	}
	.result {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}
	.result-label {
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.result-value {
		font-size: 1.05rem;
		color: var(--ink);
	}
	.foot {
		display: flex;
		gap: 0.4rem;
	}
	.foot button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.foot button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
</style>
