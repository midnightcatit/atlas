<script lang="ts">
	import type { AlgoFrame, AlgoRow } from './core';

	/**
	 * The one view every stepper draws through. It renders the primary row of
	 * values with the frame's highlights, then any auxiliary rows (merge buffers,
	 * count tables, digit and value buckets), then the settled result. It is
	 * presentational: it reads a frame and draws it, and never computes a step.
	 */
	let {
		frame,
		kind,
		target,
	}: {
		frame: AlgoFrame;
		kind: 'sort' | 'search';
		target: number;
	} = $props();

	const active = $derived(new Set(frame.active));
	const write = $derived(new Set(frame.write));
	const locked = $derived(new Set(frame.locked));
	const win = $derived(frame.window);

	function inWindow(i: number): boolean {
		return win !== null && i >= win[0] && i <= win[1];
	}

	/** Whole numbers as they are, decimals to two places, so a bucket of 0.42 reads. */
	function fmt(v: number): string {
		return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
	}
</script>

<div class="view">
	<div class="row" role="list" aria-label="Values">
		{#each frame.array as value, i (i)}
			<div
				class="slot"
				class:win={win !== null && inWindow(i)}
				class:dim={win !== null && !inWindow(i)}
				class:active={active.has(i)}
				class:write={write.has(i)}
				class:pivot={frame.pivot === i}
				class:locked={locked.has(i)}
				class:match={kind === 'search' && value === target}
				role="listitem"
				aria-label={`Index ${i}: ${fmt(value)}`}
			>
				<span class="value tabular">{fmt(value)}</span>
				<span class="index tabular">{i}</span>
			</div>
		{/each}
	</div>

	{#each frame.aux as row, r (r)}
		<div class="aux">
			<span class="aux-label">{row.label}</span>
			<div class="buckets">
				{#each row.buckets as bucket, b (b)}
					<div class="bucket" class:on={bucket.active}>
						<span class="bucket-label tabular">{bucket.label}</span>
						<span class="bucket-items tabular">{bucket.items.map(fmt).join(' ')}</span>
					</div>
				{/each}
			</div>
		</div>
	{/each}

	{#if kind === 'search' && frame.result !== null}
		<p class="result tabular" class:miss={frame.result === -1}>
			{frame.result === -1 ? 'not present' : `index ${frame.result}`}
		</p>
	{/if}
</div>

<style>
	.view {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.row {
		display: flex;
		gap: 0.3rem;
		flex-wrap: wrap;
	}
	.slot {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 2.7rem;
		height: 2.9rem;
		padding: 0 0.2rem;
		border: 1px solid var(--hairline-strong);
		border-radius: 7px;
		background: var(--sunken);
		transition:
			border-color var(--dur-1) var(--ease-standard),
			box-shadow var(--dur-1) var(--ease-standard),
			opacity var(--dur-1) var(--ease-standard);
	}
	.slot.win {
		background: var(--wash);
		border-color: color-mix(in oklab, var(--signal) 40%, var(--hairline-strong));
	}
	.slot.dim {
		opacity: 0.35;
	}
	.slot.locked {
		background: color-mix(in oklab, var(--chart-4) 14%, var(--die));
		border-color: color-mix(in oklab, var(--chart-4) 50%, var(--hairline-strong));
	}
	.slot.active {
		border-color: var(--signal);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--signal) 28%, transparent);
	}
	.slot.write {
		border-color: var(--copper);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--copper) 28%, transparent);
	}
	.slot.pivot {
		border-color: var(--clock);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--clock) 26%, transparent);
	}
	.slot.match::after {
		content: '';
		position: absolute;
		top: -0.35rem;
		width: 6px;
		height: 6px;
		border-radius: 999px;
		background: var(--chart-6);
	}
	.value {
		font-size: 0.92rem;
		color: var(--ink);
		line-height: 1;
	}
	.index {
		position: absolute;
		bottom: 2px;
		font-size: 0.58rem;
		color: var(--steel);
	}

	.aux {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.aux-label {
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.buckets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.bucket {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 2.2rem;
		padding: 0.25rem 0.35rem;
		border: 1px solid var(--hairline);
		border-radius: 6px;
		background: var(--die);
		transition:
			border-color var(--dur-1) var(--ease-standard),
			background-color var(--dur-1) var(--ease-standard);
	}
	.bucket.on {
		border-color: var(--signal);
		background: var(--wash);
	}
	.bucket-label {
		font-size: 0.6rem;
		color: var(--steel);
	}
	.bucket-items {
		font-size: 0.78rem;
		color: var(--ink);
		min-height: 1rem;
	}

	.result {
		align-self: flex-start;
		margin: 0;
		font-size: 0.8rem;
		color: var(--ink);
		border: 1px solid color-mix(in oklab, var(--chart-4) 50%, var(--hairline-strong));
		background: color-mix(in oklab, var(--chart-4) 12%, var(--die));
		border-radius: 999px;
		padding: 0.15rem 0.7rem;
	}
	.result.miss {
		border-color: var(--hairline-strong);
		background: var(--sunken);
		color: var(--steel);
	}
</style>
