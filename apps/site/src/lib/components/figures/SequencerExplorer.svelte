<script lang="ts">
	/**
	 * The feed's sequencer, driven by hand. It tracks the next sequence number it
	 * expects and classifies each message by it: the exact next one is applied, a
	 * higher one is a gap that must be filled before the book is trusted, and a
	 * lower one is a late or duplicate copy from the other line and is dropped. A
	 * gap is the only sign a multicast packet went missing, so this is where a wrong
	 * book is caught or missed.
	 */
	type Status = 'none' | 'ok' | 'gap' | 'duplicate';

	const START = 1;
	let expected = $state(START);
	let applied = $state(0);
	let gaps = $state<string[]>([]);
	let last = $state('Waiting for the first message.');
	let status = $state<Status>('none');

	function check(seq: number) {
		if (seq === expected) {
			last = `#${seq} is the next expected message, so it is applied.`;
			status = 'ok';
			expected += 1;
			applied += 1;
		} else if (seq > expected) {
			last = `#${seq} arrives but #${expected} never did: a gap. The missing range is flagged, not skipped silently.`;
			status = 'gap';
			gaps = [...gaps, `${expected}-${seq - 1}`];
			expected = seq + 1;
			applied += 1;
		} else {
			last = `#${seq} is a duplicate, already past #${expected - 1}: dropped.`;
			status = 'duplicate';
		}
	}

	const inOrder = () => check(expected);
	const skip = () => check(expected + 1);
	const duplicate = () => check(expected - 1);
	function reset() {
		expected = START;
		applied = 0;
		gaps = [];
		last = 'Waiting for the first message.';
		status = 'none';
	}
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>How you know you missed something</h3>
		<p class="lede">
			Feed the sequencer the next message, one that skips a number, or a duplicate copy. The sequence
			is what tells the feed handler whether the book is still whole.
		</p>
	</div>

	<div class="readout" aria-live="polite">
		<span>expecting</span><b class="tabular">#{expected}</b>
		<span class="op">·</span>
		<span>applied</span><b class="tabular">{applied}</b>
		<span class="op">·</span>
		<span>result</span>
		<b class="chip" class:ok={status === 'ok'} class:gap={status === 'gap'} class:dup={status === 'duplicate'}>
			{status === 'none' ? 'waiting' : status}
		</b>
	</div>

	<p class="note" aria-live="polite">{last}</p>

	<div class="gaps" aria-live="polite">
		<span class="glabel">gaps detected</span>
		{#if gaps.length === 0}
			<span class="none">none</span>
		{:else}
			{#each gaps as g (g)}
				<span class="gap-chip tabular">{g}</span>
			{/each}
		{/if}
	</div>

	<div class="controls">
		<button type="button" onclick={inOrder}>Next in order</button>
		<button type="button" onclick={skip}>Skip one</button>
		<button type="button" onclick={duplicate}>Duplicate</button>
		<button type="button" onclick={reset}>Reset</button>
	</div>

	<figcaption>
		A small gap is filled by retransmit from a replay service; a large one, or a lost snapshot, needs a
		fresh snapshot and a replay up to the live point. Either way the decision starts here, with the
		sequence number. A feed handler that does not track it serves a wrong book, and a wrong book is
		worse than no book at all.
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
	.readout {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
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
	.chip.ok {
		color: var(--chart-4);
	}
	.chip.gap {
		color: var(--copper);
	}
	.chip.dup {
		color: var(--steel);
	}
	.op {
		color: var(--hairline-strong);
	}
	.note {
		margin: 0.6rem 0 0;
		font-size: 0.85rem;
		color: var(--ink);
		min-height: 1.2rem;
	}
	.gaps {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 0.6rem;
	}
	.glabel {
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.gap-chip {
		font-size: 0.8rem;
		color: var(--copper);
		border: 1px solid color-mix(in oklab, var(--copper) 45%, transparent);
		border-radius: 999px;
		padding: 0.1rem 0.6rem;
	}
	.none {
		font-size: 0.82rem;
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
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
