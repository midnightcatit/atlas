<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * A latency budget for one request, split across the stages it crosses. The bar
	 * is the whole promise the user waits for, 200 milliseconds, and each segment is
	 * a stage's share. The point: the fleet stages near the end hold most of the
	 * budget, so that is where a design change pays.
	 */
	const total = 200;
	const segments = [
		{ label: 'DNS lookup', ms: 20, color: 'var(--chart-2)' },
		{ label: 'TLS handshake', ms: 40, color: 'var(--chart-3)' },
		{ label: 'server processing', ms: 60, color: 'var(--chart-1)' },
		{ label: 'database and replicas', ms: 50, color: 'var(--chart-5)' },
		{ label: 'network legs', ms: 30, color: 'var(--chart-4)' },
	];

	let shown = $state(false);
	onMount(() => {
		requestAnimationFrame(() => (shown = true));
	});
</script>

<figure class="budget">
	<p class="eyebrow">A 200 ms request budget, by stage</p>
	<div class="bar">
		{#each segments as s (s.label)}
			<span class="seg" class:on={shown} style={`--w: ${(s.ms / total) * 100}%; background: ${s.color}`}></span>
		{/each}
	</div>
	<ul class="legend">
		{#each segments as s (s.label)}
			<li><i style={`background: ${s.color}`}></i>{s.label}<span class="ms tabular">{s.ms} ms</span></li>
		{/each}
	</ul>
	<figcaption>
		The three stages at the right, the server, the database, and the network, hold four fifths of the
		budget, and a cross-region round trip alone can be more than all of it. The front of the pipeline,
		the machine itself, is effectively free at this scale. A budget like this is how you decide where to
		spend engineering, before you write a line. The numbers are illustrative of a typical web request.
	</figcaption>
</figure>

<style>
	.budget {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.bar {
		display: flex;
		height: 22px;
		border-radius: 999px;
		overflow: hidden;
		margin-top: 0.6rem;
		background: var(--sunken);
	}
	.seg {
		width: 0;
		transition: width 1.1s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.seg.on {
		width: var(--w);
	}
	.legend {
		list-style: none;
		margin: 0.8rem 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.2rem;
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.83rem;
	}
	.legend i {
		width: 0.7rem;
		height: 3px;
		border-radius: 2px;
		display: inline-block;
	}
	.ms {
		color: var(--steel);
		margin-left: 0.2rem;
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
