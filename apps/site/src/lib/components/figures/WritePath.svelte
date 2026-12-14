<script lang="ts">
	import TimelineStepper from '$lib/components/interactive/TimelineStepper.svelte';

	/**
	 * A write through a cache, a primary, and a replica. The write goes to the
	 * primary, the primary replicates it, the cache is updated or dropped, and a
	 * later read may hit the cache, the primary, or a replica. Where the read lands
	 * decides what it sees, which is the consistency question in one picture.
	 */
	const steps = [
		{ label: 'Write arrives', detail: 'The application sends the write to the store, and it is the primary that accepts it.' },
		{ label: 'Primary commits', detail: 'The primary writes the row and records it in its log, so the change is durable and ordered.' },
		{ label: 'Replicates', detail: 'The primary ships the log entry to the replicas, which apply it, usually a moment behind.' },
		{ label: 'Cache updated', detail: 'The cache entry is set or dropped, so the next read does not return the old value.' },
		{ label: 'A read arrives', detail: 'A read may hit the cache (fast), the primary (current), or a replica (possibly a moment behind).' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>A write, and where the next read lands</h3>
		<p class="lede">Step through a write. The read that follows can see the new value or an older one, depending on which copy answers.</p>
	</div>
	<TimelineStepper {steps} />
	<figcaption>
		The write is one path and the read is another, and the gap between them is the consistency question. A read from the
		primary or a just-updated cache sees the new value; a read from a replica that has not caught up may see the old one. That
		is fine for a dashboard and wrong for the balance you just changed. Knowing which store is the source of truth and which
		are copies is what keeps a system from showing two different answers to the same question.
	</figcaption>
</figure>

<style>
	.chart {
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
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
