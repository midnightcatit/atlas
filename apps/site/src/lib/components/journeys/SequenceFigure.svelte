<script lang="ts">
	import { formatDuration, type Journey } from '@m2m/curriculum';

	/**
	 * The request as a sequence: who does what, in order, with the illustrative
	 * latency of each step. The colour marks the kind of work, so a glance shows
	 * whether the journey is bound by the network, a database, or the GPU.
	 */
	let { journey }: { journey: Journey } = $props();

	const KIND_VAR: Record<string, string> = {
		net: 'var(--chart-2)',
		edge: 'var(--chart-1)',
		compute: 'var(--chart-3)',
		cache: 'var(--chart-4)',
		db: 'var(--chart-5)',
		queue: 'var(--chart-6)',
		store: 'var(--chart-7)',
		render: 'var(--chart-8)',
		gpu: 'var(--copper)',
	};
</script>

<figure class="chart">
	<div class="head">
		<p class="eyebrow">Request sequence</p>
		<h3>{journey.app}</h3>
	</div>
	<ol class="seq">
		{#each journey.steps as s, i (i)}
			<li class="step">
				<span class="n tabular">{i + 1}</span>
				<span class="dot" style={`background: ${KIND_VAR[s.kind] ?? 'var(--steel)'}`}></span>
				<span class="actor">{s.actor}</span>
				<span class="action">{s.action}</span>
				<span class="dur tabular">{formatDuration(s.us)}</span>
			</li>
		{/each}
	</ol>
	<figcaption>
		Same steps, plotted by cost, are in the chart below. Numbers are illustrative, not a datasheet.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head {
		margin-bottom: 0.7rem;
	}
	.head h3 {
		font-size: 1rem;
		margin: 0.2rem 0 0;
	}
	.seq {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.step {
		display: grid;
		grid-template-columns: 1.4rem 0.7rem 9rem 1fr auto;
		gap: 0.6rem;
		align-items: center;
		padding: 0.4rem 0;
		border-bottom: 1px solid var(--hairline);
		font-size: 0.88rem;
	}
	.step:last-child {
		border-bottom: 0;
	}
	.n {
		color: var(--steel);
		font-size: 0.75rem;
	}
	.dot {
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 50%;
	}
	.actor {
		font-family: var(--font-display);
		font-weight: 600;
	}
	.action {
		color: var(--steel);
	}
	.dur {
		color: var(--ink);
		white-space: nowrap;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	@media (max-width: 640px) {
		.step {
			grid-template-columns: 1.4rem 0.7rem 1fr auto;
		}
		.action {
			display: none;
		}
	}
</style>
