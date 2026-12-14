<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * The consistency ladder. Each rung is a promise a reader can make, from the
	 * strongest, which needs coordination on every operation, down to eventual,
	 * which needs almost none. The bar is the coordination, which is really the
	 * latency and availability each rung costs. Grows in on load, so the strong end
	 * reads as the expensive end.
	 */
	const rungs = [
		{ name: 'Linearizable', cost: 100, note: 'a read sees the latest write' },
		{ name: 'Sequential', cost: 78, note: 'all nodes agree on one order' },
		{ name: 'Causal', cost: 46, note: 'related writes keep their order' },
		{ name: 'Read your writes', cost: 26, note: 'you see your own writes' },
		{ name: 'Eventual', cost: 6, note: 'copies converge once writes stop' },
	];

	let shown = $state(false);
	onMount(() => {
		requestAnimationFrame(() => (shown = true));
	});
</script>

<figure class="ladder">
	<p class="eyebrow">Coordination each rung needs</p>
	<ul>
		{#each rungs as r (r.name)}
			<li>
				<span class="name">{r.name}</span>
				<span class="bar"><span class="fill" class:on={shown} style={`--w: ${r.cost}%`}></span></span>
				<span class="note">{r.note}</span>
			</li>
		{/each}
	</ul>
	<figcaption>
		The strong end of the ladder is the expensive end, because every operation has to wait for the
		nodes to agree. Climbing down buys availability and latency, so the useful question is not
		whether a system is consistent but which rung it promises, and whether that promise is the one
		the application actually needs.
	</figcaption>
</figure>

<style>
	.ladder {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	ul {
		list-style: none;
		margin: 0.6rem 0 0;
		padding: 0;
	}
	li {
		display: grid;
		grid-template-columns: 11rem 1fr 15rem;
		align-items: center;
		gap: 0.7rem;
		padding: 0.3rem 0;
	}
	.name {
		font-size: 0.85rem;
	}
	.bar {
		position: relative;
		height: 8px;
		border-radius: 999px;
		background: var(--sunken);
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		width: 0;
		border-radius: 999px;
		background: linear-gradient(90deg, var(--chart-3), var(--chart-1));
		transition: width 1.1s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.fill.on {
		width: var(--w);
	}
	.note {
		font-size: 0.8rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	@media (max-width: 640px) {
		li {
			grid-template-columns: 9rem 1fr;
		}
		.note {
			display: none;
		}
	}
</style>
