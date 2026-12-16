<script lang="ts">
	/**
	 * A small heap and the bookkeeping C asks you to do by hand. Allocate a block,
	 * use it, free it, and then try to use or free it again. The arena refuses the
	 * two classic C bugs, a use of a freed block and a free of a block that is
	 * already gone, and it shows the leak count that a program leaving blocks live
	 * would carry. Rust's ownership rules make these impossible before the program
	 * runs; here you trip them by hand and watch them caught.
	 */
	const CAPACITY = 8;
	const BLOCK = 16;

	let slots = $state<boolean[]>(Array(CAPACITY).fill(false));
	let handle = $state<number | null>(null);
	let status = $state<{ kind: 'ok' | 'error'; text: string } | null>(null);

	const live = $derived(slots.filter(Boolean).length);

	function allocate() {
		const i = slots.findIndex((s) => !s);
		if (i === -1) {
			status = { kind: 'error', text: 'Arena is full: no free block.' };
			return;
		}
		slots = slots.map((s, k) => (k === i ? true : s));
		handle = i;
		status = { kind: 'ok', text: `Allocated a ${BLOCK}-byte block at handle ${i}.` };
	}

	function use() {
		if (handle === null) {
			status = { kind: 'error', text: 'No handle to use. Allocate a block first.' };
			return;
		}
		if (!slots[handle]) {
			status = {
				kind: 'error',
				text: `Use after free: handle ${handle} was freed. In C this is silent corruption.`,
			};
			return;
		}
		status = { kind: 'ok', text: `Read handle ${handle}: a live ${BLOCK}-byte block.` };
	}

	function free() {
		if (handle === null) {
			status = { kind: 'error', text: 'No handle to free. Allocate a block first.' };
			return;
		}
		if (!slots[handle]) {
			status = {
				kind: 'error',
				text: `Double free: handle ${handle} was already freed, which corrupts the free list.`,
			};
			return;
		}
		slots = slots.map((s, k) => (k === handle ? false : s));
		status = { kind: 'ok', text: `Freed handle ${handle}.` };
	}

	function reset() {
		slots = Array(CAPACITY).fill(false);
		handle = null;
		status = null;
	}
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Ownership is bookkeeping the language can check</h3>
		<p class="lede">
			A small arena of eight 16-byte blocks. Allocate, use, free, then try to use or free the same
			handle again and watch the two classic C bugs get caught.
		</p>
	</div>

	<div class="arena" role="group" aria-label="Arena blocks">
		{#each slots as isLive, i (i)}
			<div class="slot" class:live={isLive} class:selected={handle === i}>
				<span class="slot-id tabular">{i}</span>
				<span class="slot-state">{isLive ? 'live' : 'free'}</span>
			</div>
		{/each}
	</div>

	<div class="controls">
		<button type="button" onclick={allocate}>Allocate 16 B</button>
		<button type="button" onclick={use}>Use handle</button>
		<button type="button" onclick={free}>Free handle</button>
		<button type="button" onclick={reset}>Reset</button>
	</div>

	<div class="readout" aria-live="polite">
		<span>Handle</span><b class="tabular">{handle === null ? 'none' : handle}</b>
		<span class="op">·</span>
		<span>Live blocks</span><b class="tabular">{live}</b>
		{#if status}
			<span class="op">·</span>
			<b class:bad={status.kind === 'error'} class:good={status.kind === 'ok'}>{status.text}</b>
		{/if}
	</div>

	<figcaption>
		A use after free reads memory the allocator may have handed to something else, which is the bug
		behind a large share of security vulnerabilities. A double free corrupts the allocator's own free
		list, so any later allocation can return memory already in use. Rust rules both out by construction:
		each value has one owner, the value is dropped once when that owner leaves scope, and a moved or
		dropped value cannot be used. A block left live at the end is a leak, still possible in Rust but
		only when you ask for it. The free here happens at a known point, which is the latency argument as
		much as the correctness one.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1.1rem 0.7rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.arena {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin: 0.8rem 0 0;
	}
	.slot {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1rem;
		width: 3.4rem;
		padding: 0.35rem 0;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--sunken);
	}
	.slot.live {
		border-color: var(--signal);
		background: color-mix(in oklab, var(--signal) 12%, var(--die));
	}
	.slot.selected {
		box-shadow: 0 0 0 2px color-mix(in oklab, var(--clock) 45%, transparent);
	}
	.slot-id {
		font-size: 0.9rem;
		color: var(--ink);
	}
	.slot-state {
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.04em;
		color: var(--steel);
	}
	.controls {
		display: flex;
		gap: 0.4rem;
		flex-wrap: wrap;
		margin-top: 0.8rem;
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
	.readout {
		display: flex;
		align-items: baseline;
		gap: 0.55rem;
		font-size: 0.82rem;
		color: var(--steel);
		flex-wrap: wrap;
		margin-top: 0.7rem;
		min-height: 2rem;
	}
	.readout b {
		font-size: 0.95rem;
		color: var(--ink);
	}
	.readout b.bad {
		color: var(--copper);
	}
	.readout b.good {
		color: var(--signal);
	}
	.op {
		color: var(--hairline-strong);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
