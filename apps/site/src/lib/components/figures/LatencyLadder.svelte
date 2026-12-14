<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * The latency ladder, animated. Every level is drawn on a log scale and grows in
	 * on load, so the gap between a cache hit and a round trip across an ocean is
	 * felt, not just read. The one table in the field that pays for itself.
	 */
	const levels = [
		{ name: 'L1 cache', ns: 1, human: 'one step' },
		{ name: 'L2 cache', ns: 4, human: 'a few steps' },
		{ name: 'L3 cache', ns: 15, human: 'across a room' },
		{ name: 'DRAM', ns: 100, human: 'down the street' },
		{ name: 'NVMe SSD', ns: 100_000, human: 'across a city' },
		{ name: 'Datacenter round trip', ns: 500_000, human: 'across a country' },
		{ name: 'Cross-continent round trip', ns: 150_000_000, human: 'around the world' },
	];
	const lo = Math.log10(1);
	const hi = Math.log10(150_000_000);
	const pct = (ns: number) => ((Math.log10(ns) - lo) / (hi - lo)) * 100;

	let shown = $state(false);
	onMount(() => {
		requestAnimationFrame(() => (shown = true));
	});

	const fmt = (ns: number) => {
		if (ns < 1000) return `${ns} ns`;
		if (ns < 1_000_000) return `${ns / 1000} µs`;
		return `${ns / 1_000_000} ms`;
	};
</script>

<figure class="ladder">
	<p class="eyebrow">Latency, in nanoseconds</p>
	<ul>
		{#each levels as l (l.name)}
			<li>
				<span class="name">{l.name}</span>
				<span class="bar"><span class="fill" class:on={shown} style={`--w: ${pct(l.ns)}%`}></span></span>
				<span class="val tabular">{fmt(l.ns)}</span>
				<span class="human">{l.human}</span>
			</li>
		{/each}
	</ul>
	<figcaption>
		The steps are the lesson: a cache hit and a DRAM read are neighbours, and everything past the
		SSD is a different world. When someone says a lookup is "fast," ask which rung.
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
		grid-template-columns: 12rem 1fr 5rem 8rem;
		align-items: center;
		gap: 0.7rem;
		padding: 0.28rem 0;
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
		background: linear-gradient(90deg, var(--chart-4), var(--chart-5));
		transition: width 1.1s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.fill.on {
		width: var(--w);
	}
	.val {
		text-align: right;
		font-size: 0.82rem;
		color: var(--ink);
	}
	.human {
		font-size: 0.78rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	@media (max-width: 640px) {
		li {
			grid-template-columns: 8rem 1fr 4rem;
		}
		.human {
			display: none;
		}
	}
</style>
