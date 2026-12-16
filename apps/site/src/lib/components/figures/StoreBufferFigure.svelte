<script lang="ts">
	/**
	 * The store buffer, made visible. Thread 1 writes x = 1 and then flag = 1, but
	 * the write to x can still be sitting in its store buffer when the write to flag
	 * reaches memory. Thread 2 that reads flag first can therefore see it set while
	 * x is still zero. Turn on a release store and an acquire load and the buffer is
	 * drained before the flag publishes, so the reader sees both. This is the whole
	 * reason the memory model exists.
	 */
	let ordering = $state(false);
	let staged = $state(false);
	let read = $state<{ flag: number; x: number } | null>(null);
	let history = $state<boolean[]>([]);

	function stage() {
		staged = true;
		read = null;
	}

	function doRead() {
		if (!staged) stage();
		const x = ordering ? 1 : 0;
		read = { flag: 1, x };
		history = [...history, x === 0].slice(-24);
	}

	function toggle(next: boolean) {
		ordering = next;
		staged = false;
		read = null;
	}

	function reset() {
		staged = false;
		read = null;
		history = [];
	}

	// Where each write sits once the writer has staged it. Without ordering the
	// payload lags in the buffer; with it, the release drains the buffer first.
	const xLocation = $derived(!staged ? 'idle' : ordering ? 'memory' : 'store buffer');
	const flagLocation = $derived(staged ? 'memory' : 'idle');
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Why a reader can see the flag before the value</h3>
		<p class="lede">
			Stage the two writes, then read. With plain writes the payload can lag in the store buffer; a
			release and an acquire force the order.
		</p>
	</div>

	<label class="switch">
		<input type="checkbox" checked={ordering} onchange={(e) => toggle(e.currentTarget.checked)} />
		release store + acquire load
	</label>

	<div class="panels">
		<div class="panel">
			<p class="panel-title">Thread 1, writer</p>
			<div class="row">
				<span class="code">x = 1</span>
				<span class="place" class:buffer={xLocation === 'store buffer'} class:mem={xLocation === 'memory'}>
					{staged ? (xLocation === 'memory' ? 'in memory' : 'store buffer') : 'not written'}
				</span>
			</div>
			<div class="row">
				<span class="code">flag = 1</span>
				<span class="place" class:mem={flagLocation === 'memory'}>
					{staged ? 'in memory' : 'not written'}
				</span>
			</div>
		</div>

		<div class="panel">
			<p class="panel-title">Thread 2, reader</p>
			<div class="row">
				<span class="code">load flag</span>
				<span class="place mem">{read ? read.flag : '·'}</span>
			</div>
			<div class="row">
				<span class="code">load x</span>
				<span class="place" class:buffer={read !== null && read.x === 0} class:mem={read !== null && read.x === 1}>
					{read ? read.x : '·'}
				</span>
			</div>
		</div>
	</div>

	<div class="controls">
		<button type="button" onclick={stage}>Stage the writes</button>
		<button type="button" onclick={doRead}>Reader loads flag, then x</button>
		<button type="button" onclick={reset}>Reset</button>
	</div>

	<div class="readout" aria-live="polite">
		{#if read}
			{#if read.x === 0}
				<b class="bad">Reader sees flag = 1 but x = 0.</b> The write to x is still in the writer's
				store buffer, so the value it was meant to publish has not reached memory.
			{:else}
				<b class="good">Reader sees flag = 1 and x = 1.</b> The release drained the buffer before
				publishing, and the acquire ordered the reads against it.
			{/if}
		{:else}
			Stage the writes, then read. Turn the ordering on and run it again.
		{/if}
	</div>

	<div class="strip" aria-hidden="true">
		{#each history as reordered, k (k)}
			<span class="cell" class:reordered={reordered}></span>
		{/each}
	</div>

	<figcaption>
		The reader always sees the flag, because that store reached memory. What it may not see is x,
		which can still be in the writer's store buffer, a private queue each core drains on its own
		schedule. This is not an unlucky interleaving of the source: no order of the two statements in the
		reader produces this unless the hardware reorders. A release store drains the buffer before
		publishing the flag, and an acquire load that sees the flag pulls in everything written before the
		release, which is the pairing the memory model is built on.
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
	.switch {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		margin: 0.7rem 0 0.2rem;
		font-size: 0.85rem;
		color: var(--ink);
	}
	.panels {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.8rem;
		margin-top: 0.6rem;
	}
	@media (max-width: 30rem) {
		.panels {
			grid-template-columns: 1fr;
		}
	}
	.panel {
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		padding: 0.6rem 0.7rem;
	}
	.panel-title {
		margin: 0 0 0.4rem;
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem;
		padding: 0.2rem 0;
	}
	.code {
		font-family: var(--font-data);
		font-size: 0.85rem;
		color: var(--ink);
	}
	.place {
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--steel);
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.1rem 0.6rem;
	}
	.place.buffer {
		color: var(--copper);
		border-color: color-mix(in oklab, var(--copper) 50%, transparent);
		background: color-mix(in oklab, var(--copper) 10%, var(--die));
	}
	.place.mem {
		color: var(--signal);
		border-color: color-mix(in oklab, var(--signal) 45%, transparent);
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
		margin-top: 0.7rem;
		font-size: 0.85rem;
		color: var(--steel);
		min-height: 2.6rem;
	}
	.readout b {
		color: var(--ink);
	}
	.readout b.bad {
		color: var(--copper);
	}
	.readout b.good {
		color: var(--signal);
	}
	.strip {
		display: flex;
		gap: 2px;
		margin-top: 0.6rem;
		min-height: 1rem;
	}
	.cell {
		width: 0.7rem;
		height: 1rem;
		border-radius: 2px;
		background: var(--signal);
		opacity: 0.85;
	}
	.cell.reordered {
		background: var(--copper);
		opacity: 1;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
