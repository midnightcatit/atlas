<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * The quorum rule as a sandbox. Set the cluster size and how many nodes are
	 * unreachable, and watch when a majority still exists. A node votes once per
	 * term and a candidate needs a majority, so two leaders cannot both win the same
	 * term, and a write commits only when a majority holds it. A five-node cluster
	 * survives the loss of two and no more.
	 */
	const inputs = [
		{ id: 'nodes', label: 'cluster size', min: 1, max: 9, step: 1, value: 5, unit: '' },
		{ id: 'down', label: 'nodes unreachable', min: 0, max: 8, step: 1, value: 0, unit: '' },
	];

	const majority = (n: number) => Math.floor(n / 2) + 1;

	function readout(values: Record<string, number>) {
		const n = values.nodes ?? 1;
		const down = Math.min(values.down ?? 0, n);
		const quorum = majority(n);
		const reachable = n - down;
		const ok = reachable >= quorum;
		return [
			{ label: 'majority (quorum)', value: String(quorum) },
			{ label: 'reachable', value: String(reachable) },
			{ label: 'failures tolerated', value: String(quorum - 1) },
			{ label: 'can elect and commit', value: ok ? 'yes' : 'no' },
		];
	}

	const DOT = 26;
	const GAP = 8;
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Majority, not all</h3>
		<p class="lede">
			Set the cluster and how many nodes are unreachable. While a majority is reachable, an election
			can pick a leader and a write can commit; below it, the cluster stops making progress, which
			is what keeps two leaders from being elected at once.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const n = values.nodes ?? 1}
			{@const down = Math.min(values.down ?? 0, n)}
			{@const quorum = majority(n)}
			{@const reachable = n - down}
			{@const W = n * (DOT + GAP) + GAP}
			<svg
				viewBox={`0 0 ${W} 56`}
				role="img"
				aria-label="Cluster nodes, with unreachable ones greyed and reachable ones sized to the quorum"
			>
				{#each Array.from({ length: n }, (_, i) => i) as i (i)}
					{@const isDown = i >= n - down}
					<circle
						class="node"
						class:down={isDown}
						class:in-quorum={i < quorum}
						cx={GAP + DOT / 2 + i * (DOT + GAP)}
						cy="28"
						r="10"
					/>
				{/each}
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		A quorum is what tolerates failure. Waiting for every node means one slow node stalls
		everything, which is why a consensus write is a round trip to a majority: that is the latency
		you pay for the guarantee.
	</figcaption>
</figure>

<style>
	.interactive {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 22rem;
	}
	.node {
		fill: var(--signal);
		opacity: 0.35;
	}
	.node.in-quorum {
		opacity: 1;
	}
	.node.down {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.4;
		opacity: 1;
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
