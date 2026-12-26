<script lang="ts">
	import { prefersReducedMotion } from '../motion';
	import type { AlgoFrame } from './core';

	/**
	 * The one view every stepper draws through. It lays the primary row out by
	 * position and keys each value by its stable id, so when two values trade
	 * places the two slide past each other with a transform transition, while a
	 * comparison only changes a highlight in place. A search draws a probe that
	 * slides from one index to the next. It then draws any auxiliary rows (merge
	 * buffers, count tables, digit and value buckets) and the settled result. It
	 * is presentational: it reads a frame and draws it, and never computes a step.
	 */
	let {
		frame,
		ids,
		kind,
		target,
	}: {
		frame: AlgoFrame;
		ids: string[];
		kind: 'sort' | 'search';
		target: number;
	} = $props();

	// How long a value takes to travel to its new slot. Reduced motion cancels the
	// tween, so a swapped value lands in place with no travel, matching the
	// structure builder.
	const travelMs = prefersReducedMotion() ? 0 : 420;

	const active = $derived(new Set(frame.active));
	const write = $derived(new Set(frame.write));
	const locked = $derived(new Set(frame.locked));
	const win = $derived(frame.window);

	// One entry per position, carrying the value, its index, and the id that
	// follows it. The order is the array order; the slot's place is its transform.
	const items = $derived(
		frame.array.map((value, index) => ({ id: ids[index] ?? `slot-${index}`, value, index })),
	);
	const ticks = $derived(Array.from({ length: frame.array.length }, (_, i) => i));
	// The search probe: the single index under comparison, drawn as one highlight
	// that travels. A sort comparison draws its two slots in place instead.
	const probe = $derived(kind === 'search' ? (frame.active[0] ?? null) : null);

	function inWindow(i: number): boolean {
		return win !== null && i >= win[0] && i <= win[1];
	}

	/** Whole numbers as they are, decimals to two places, so a bucket of 0.42 reads. */
	function fmt(v: number): string {
		return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
	}
</script>

<div class="view" style="--travel: {travelMs}ms">
	<div class="scroller">
		<div class="row" role="list" aria-label="Values" style="--count: {frame.array.length}">
			{#each items as it (it.id)}
				<div
					class="slot"
					class:win={win !== null && inWindow(it.index)}
					class:dim={win !== null && !inWindow(it.index)}
					class:active={kind === 'sort' && active.has(it.index)}
					class:write={write.has(it.index)}
					class:pivot={frame.pivot === it.index}
					class:locked={locked.has(it.index)}
					class:match={kind === 'search' && it.value === target}
					style="--i: {it.index}"
					role="listitem"
					aria-label={`Index ${it.index}: ${fmt(it.value)}`}
				>
					<span class="value tabular">{fmt(it.value)}</span>
				</div>
			{/each}
			{#if probe !== null}
				<div class="probe" style="--i: {probe}" role="presentation" aria-hidden="true"></div>
			{/if}
		</div>
		<div class="ruler" aria-hidden="true" style="--count: {frame.array.length}">
			{#each ticks as i (i)}
				<span class="tick tabular" style="--i: {i}">{i}</span>
			{/each}
		</div>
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
		--slot: 3rem;
		--gap: 0.4rem;
		--step: calc(var(--slot) + var(--gap));
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}

	.scroller {
		overflow-x: auto;
		overflow-y: hidden;
		padding: 0.45rem 0.2rem 0.15rem;
		margin: -0.45rem -0.2rem -0.15rem;
	}
	.row {
		position: relative;
		height: 2.9rem;
		width: calc(var(--count, 0) * var(--step));
	}
	.slot {
		position: absolute;
		top: 0;
		left: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--slot);
		height: 2.9rem;
		padding: 0 0.2rem;
		border: 1px solid var(--hairline-strong);
		border-radius: 7px;
		background: var(--sunken);
		transform: translateX(calc(var(--i, 0) * var(--step)));
		transition:
			transform var(--travel, 0ms) var(--ease-standard),
			border-color var(--dur-1) var(--ease-standard),
			box-shadow var(--dur-1) var(--ease-standard),
			background-color var(--dur-2) var(--ease-standard),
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
		top: 0.15rem;
		right: 0.2rem;
		width: 6px;
		height: 6px;
		border-radius: 999px;
		background: var(--chart-6);
	}
	.probe {
		position: absolute;
		top: 0;
		left: 0;
		width: var(--slot);
		height: 2.9rem;
		border: 1px solid var(--signal);
		border-radius: 7px;
		background: color-mix(in oklab, var(--signal) 14%, transparent);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--signal) 24%, transparent);
		pointer-events: none;
		transform: translateX(calc(var(--i, 0) * var(--step)));
		transition: transform var(--travel, 0ms) var(--ease-standard);
	}

	.ruler {
		position: relative;
		height: 0.9rem;
		width: calc(var(--count, 0) * var(--step));
	}
	.tick {
		position: absolute;
		top: 0;
		left: 0;
		width: var(--slot);
		text-align: center;
		font-size: 0.58rem;
		color: var(--steel);
		transform: translateX(calc(var(--i, 0) * var(--step)));
	}

	.value {
		font-size: 0.92rem;
		color: var(--ink);
		line-height: 1;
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
