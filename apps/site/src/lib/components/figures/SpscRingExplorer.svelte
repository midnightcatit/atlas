<script lang="ts">
	/**
	 * The single-producer single-consumer ring, driven by hand. Push and pop the
	 * same fixed loop of slots the lab builds, and watch the two free-running
	 * counters advance, wrap the mask, and refuse a push when the ring is full. The
	 * point on show is the arithmetic: a slot is index & (N - 1), full is write-read
	 * equal to N, and nothing is ever overwritten, so a full ring is backpressure
	 * rather than silent loss.
	 */
	const CAPACITY = 8;
	const MASK = CAPACITY - 1;

	let slots = $state<(number | null)[]>(Array(CAPACITY).fill(null));
	let write = $state(0);
	let read = $state(0);
	let next = $state(0);
	let note = $state('Empty. Push a value to begin.');

	const count = $derived(write - read);
	const full = $derived(count === CAPACITY);
	const empty = $derived(count === 0);
	const ringState = $derived(empty ? 'empty' : full ? 'full' : `${count} queued`);

	function push() {
		if (full) {
			note = `Full: push refused, the producer waits. That is backpressure, not an overwrite.`;
			return;
		}
		const slot = write & MASK;
		slots = slots.map((v, i) => (i === slot ? next : v));
		write += 1;
		note = `Wrote ${next} into slot ${write - 1} & ${MASK} = ${slot}, then advanced write to ${write}.`;
		next += 1;
	}
	function pop() {
		if (empty) {
			note = 'Empty: nothing to pop.';
			return;
		}
		const slot = read & MASK;
		const value = slots[slot];
		slots = slots.map((v, i) => (i === slot ? null : v));
		read += 1;
		note = `Read ${value} from slot ${read - 1} & ${MASK} = ${slot}, then advanced read to ${read}.`;
	}
	function reset() {
		slots = Array(CAPACITY).fill(null);
		write = 0;
		read = 0;
		next = 0;
		note = 'Empty. Push a value to begin.';
	}
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Drive the ring, watch the cursors</h3>
		<p class="lede">
			A fixed loop of eight slots and two counters that only move forward. The writer owns the write
			counter and the reader owns the read counter, so no word is shared for writing and no lock is
			needed.
		</p>
	</div>

	<div class="ring" role="img" aria-label="An eight-slot ring buffer with the current values and the read and write cursors marked">
		{#each slots as value, i (i)}
			{@const isRead = !empty && (read & MASK) === i}
			{@const isWrite = !full && (write & MASK) === i}
			<div class="slot" class:filled={value !== null} class:read={isRead} class:write={isWrite}>
				<span class="idx tabular">{i}</span>
				<span class="val tabular">{value === null ? '·' : value}</span>
				<span class="cursor">{isRead ? 'read' : isWrite ? 'write' : ''}</span>
			</div>
		{/each}
	</div>

	<div class="readout" aria-live="polite">
		<span>state</span><b class="chip" class:on={full || empty}>{ringState}</b>
		<span class="op">·</span>
		<span>write</span><b class="tabular">{write}</b>
		<span class="op">·</span>
		<span>read</span><b class="tabular">{read}</b>
		<span class="op">·</span>
		<span>mask</span><b class="tabular">{MASK}</b>
	</div>

	<p class="note" aria-live="polite">{note}</p>

	<div class="controls">
		<button type="button" onclick={push}>Push</button>
		<button type="button" onclick={pop}>Pop</button>
		<button type="button" onclick={reset}>Reset</button>
	</div>

	<figcaption>
		The slot for message number i is always i & (N - 1), a mask instead of a division, which is why the
		capacity is a power of two. The ring is full when write minus read equals N, and empty when the two
		counters are equal. Filling it shows the bounded behavior: the producer stops rather than clobbers
		data the reader has not taken.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.ring {
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		gap: 0.35rem;
	}
	.slot {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.15rem;
		padding: 0.5rem 0.2rem 0.35rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
	}
	.slot.filled {
		background: color-mix(in oklab, var(--chart-2) 12%, var(--die));
	}
	.slot.read {
		border-color: var(--signal);
		box-shadow: inset 0 0 0 1px var(--signal);
	}
	.slot.write {
		border-color: var(--copper);
		box-shadow: inset 0 0 0 1px var(--copper);
	}
	.idx {
		font-size: 0.68rem;
		color: var(--steel);
	}
	.val {
		font-size: 1.05rem;
		color: var(--ink);
	}
	.cursor {
		font-family: var(--font-data);
		font-size: 0.6rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--steel);
		min-height: 0.8rem;
	}
	.slot.read .cursor {
		color: var(--signal);
	}
	.slot.write .cursor {
		color: var(--copper);
	}
	.readout {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 0.7rem;
		font-size: 0.82rem;
		color: var(--steel);
	}
	.readout b {
		font-size: 1rem;
		color: var(--ink);
	}
	.chip {
		font-family: var(--font-data);
		font-size: 0.78rem;
	}
	.chip.on {
		color: var(--copper);
	}
	.op {
		color: var(--hairline-strong);
	}
	.note {
		margin: 0.6rem 0 0;
		font-size: 0.83rem;
		color: var(--steel);
		min-height: 1.2rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
		margin-top: 0.6rem;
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
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
