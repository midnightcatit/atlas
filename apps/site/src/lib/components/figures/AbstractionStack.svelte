<script lang="ts">
	/**
	 * The abstraction stack, as one interactive figure. Each layer is a promise to
	 * hide the one below it, and each crossing charges rent. Pick a layer to see
	 * what it hides and what it costs to break through. The point is that the stack
	 * is not many ideas, it is one idea repeated upward.
	 */
	interface Layer {
		key: string;
		name: string;
		hides: string;
		cost: string;
	}
	const layers: Layer[] = [
		{
			key: 'dist',
			name: 'Distributed system',
			hides: 'many machines',
			cost: 'coordination and network partitions, and a round trip per consensus step',
		},
		{
			key: 'svc',
			name: 'Service and API',
			hides: 'the network',
			cost: 'a network round trip, a timeout, and a retry when it fails',
		},
		{
			key: 'net',
			name: 'Network stack and sockets',
			hides: 'the wire',
			cost: 'packets, loss, and the milliseconds a hop adds',
		},
		{
			key: 'rt',
			name: 'Library and runtime',
			hides: 'the OS calls',
			cost: 'allocation, and the pauses a collector takes',
		},
		{
			key: 'os',
			name: 'Operating system',
			hides: 'the hardware',
			cost: 'a syscall of hundreds of nanoseconds, a context switch of microseconds',
		},
		{
			key: 'mem',
			name: 'Caches and memory',
			hides: 'where the data lives',
			cost: 'a miss to DRAM, about a hundred times a hit',
		},
		{
			key: 'isa',
			name: 'Instruction set',
			hides: 'the gates',
			cost: 'fetch and decode, a few cycles per instruction',
		},
		{
			key: 'gate',
			name: 'Gates',
			hides: 'the physics',
			cost: 'a switching event, around a nanosecond',
		},
	];
	let sel = $state('svc');
	const current = $derived(layers.find((l) => l.key === sel)!);
</script>

<figure class="stack">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>The stack, and what each layer hides</h3>
		<p class="lede">Pick a layer. The top of the stack hides the most and costs the most to break through.</p>
	</div>

	<div class="column">
		{#each layers as l (l.key)}
			<button
				type="button"
				class:sel={l.key === sel}
				aria-pressed={l.key === sel}
				onclick={() => (sel = l.key)}
			>
				{l.name}
			</button>
		{/each}
	</div>

	<div class="readout">
		<p><span class="eyebrow">Hides</span> {current.hides}.</p>
		<p><span class="eyebrow">Cost to cross</span> {current.cost}.</p>
	</div>

	<figcaption>
		Every layer is a name that lets you ignore the one below it, and every layer charges rent for the
		favour. Read upward and the hiding grows and the cost grows with it, which is why the same word,
		"call", means a nanosecond at the bottom and tens of milliseconds at the top.
	</figcaption>
</figure>

<style>
	.stack {
		margin: 1.8rem 0;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.8rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.column {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.column button {
		text-align: left;
		border: 1px solid var(--hairline-strong);
		border-left-width: 3px;
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		font: inherit;
		font-size: 0.9rem;
		padding: 0.45rem 0.8rem;
		cursor: pointer;
	}
	.column button:hover {
		border-color: var(--signal);
	}
	.column button.sel {
		border-color: var(--signal);
		border-left-color: var(--signal);
		background: var(--wash);
	}
	.readout {
		margin-top: 1rem;
		padding: 0.7rem 0.9rem;
		border-left: 2px solid var(--signal);
		background: var(--wash);
		border-radius: 0 var(--radius) var(--radius) 0;
	}
	.readout p {
		margin: 0;
		font-size: 0.88rem;
	}
	.readout p + p {
		margin-top: 0.35rem;
	}
	.readout .eyebrow {
		margin-right: 0.4rem;
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
