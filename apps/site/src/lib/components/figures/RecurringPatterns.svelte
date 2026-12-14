<script lang="ts">
	/**
	 * The same shapes at every level. A buffer, a cache, a translator, and a
	 * scheduler appear in the core, in the operating system, on the network, and
	 * across a fleet, doing the same job at a different distance. The connective
	 * point: a new layer is usually a familiar shape at a new altitude, not a new
	 * concept.
	 */
	const columns = ['Core', 'Operating system', 'Network', 'Fleet'];
	const rows = [
		{ shape: 'Buffer', cells: ['store buffer', 'socket buffer', 'NIC receive ring', 'message queue or log'] },
		{ shape: 'Cache', cells: ['L1 and L2 cache', 'page cache', 'CDN edge', 'read replica'] },
		{ shape: 'Translator', cells: ['page table walk', 'file descriptor table', 'DNS resolver', 'service registry'] },
		{ shape: 'Scheduler', cells: ['out-of-order issue', 'thread scheduler', 'packet scheduler', 'load balancer'] },
	];
</script>

<figure class="patterns">
	<p class="eyebrow">The same shape at four levels</p>
	<div class="grid">
		<span class="corner"></span>
		{#each columns as c (c)}
			<span class="col">{c}</span>
		{/each}
		{#each rows as r (r.shape)}
			<span class="row">{r.shape}</span>
			{#each r.cells as cell (cell)}
				<span class="cell">{cell}</span>
			{/each}
		{/each}
	</div>
	<figcaption>
		Read a row and one idea appears four times. A CPU cache and a CDN are the same trade at different
		distances. A store buffer, a socket buffer, and a message queue all decouple a fast producer from
		a slow consumer. A page table and DNS both turn a name into a location. When a new layer looks
		unfamiliar, ask which row it belongs to: it usually already has a name you know.
	</figcaption>
</figure>

<style>
	.patterns {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.grid {
		display: grid;
		grid-template-columns: 7rem repeat(4, 1fr);
		gap: 0.4rem;
		margin-top: 0.6rem;
	}
	.corner {
		display: block;
	}
	.col {
		font-family: var(--font-data);
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--steel);
	}
	.row {
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--copper);
	}
	.cell {
		font-size: 0.82rem;
		font-family: var(--font-data);
		background: var(--sunken);
		border-radius: var(--radius);
		padding: 0.35rem 0.5rem;
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	@media (max-width: 640px) {
		.grid {
			grid-template-columns: 5.5rem repeat(4, 1fr);
			gap: 0.25rem;
		}
		.cell {
			font-size: 0.72rem;
			padding: 0.25rem 0.3rem;
		}
	}
</style>
