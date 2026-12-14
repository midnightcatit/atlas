<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * The cost of crossing a boundary. Each row is one kind of crossing, from a
	 * function call inside a process up to a round trip across the world, drawn on
	 * a log scale. The point is the spread: the same act, "call something", spans
	 * five orders of magnitude as the layer underneath hides more of the machine.
	 */
	const rows = [
		{ name: 'function call, same process', ns: 1 },
		{ name: 'virtual call through an interface', ns: 3 },
		{ name: 'handoff between threads', ns: 100 },
		{ name: 'syscall, into the kernel', ns: 300 },
		{ name: 'context switch', ns: 3000 },
		{ name: 'device read, SSD', ns: 100_000 },
		{ name: 'datacenter round trip', ns: 500_000 },
		{ name: 'cross-continent round trip', ns: 50_000_000 },
	];
	const lo = Math.log10(1);
	const hi = Math.log10(50_000_000);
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

<figure class="budget">
	<p class="eyebrow">Cost of crossing a boundary</p>
	<ul>
		{#each rows as r (r.name)}
			<li>
				<span class="name">{r.name}</span>
				<span class="bar"><span class="fill" class:on={shown} style={`--w: ${pct(r.ns)}%`}></span></span>
				<span class="val tabular">{fmt(r.ns)}</span>
			</li>
		{/each}
	</ul>
	<figcaption>
		The rungs are illustrative, on a log scale, and the order of magnitude is the lesson. A kernel
		crossing costs hundreds of times a function call, a device hundreds of times that, and a network
		hop far more again. The higher the layer, the more it hides and the more it charges when you break
		through it.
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
	ul {
		list-style: none;
		margin: 0.6rem 0 0;
		padding: 0;
	}
	li {
		display: grid;
		grid-template-columns: 15rem 1fr 5rem;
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
		background: linear-gradient(90deg, var(--chart-2), var(--chart-5));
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
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	@media (max-width: 640px) {
		li {
			grid-template-columns: 10rem 1fr 4rem;
		}
	}
</style>
