<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * First touch, made visible. A buffer of eight pages is initialized by one node
	 * or split between two, and the page's home is the node of whoever writes it
	 * first. The reads are fixed: each node reads its own half. When one node
	 * initializes everything, the other reads its whole half from the far node and
	 * pays the remote tax on every access; when each node initializes its own half,
	 * every read is local.
	 */
	const PAGES = 8;
	const HALF = PAGES / 2;

	/** The node that first wrote a page owns it. */
	function homeNode(page: number, node0: number): 0 | 1 {
		return page < node0 ? 0 : 1;
	}
	/** Each node reads its own half of the buffer. */
	function readerNode(page: number): 0 | 1 {
		return page < HALF ? 0 : 1;
	}
	function remoteReads(node0: number): number {
		let n = 0;
		for (let p = 0; p < PAGES; p++) if (homeNode(p, node0) !== readerNode(p)) n += 1;
		return n;
	}

	const inputs = [
		{ id: 'node0', label: 'pages first written by node 0', min: 0, max: PAGES, step: 1, value: PAGES },
	];

	function readout(values: Record<string, number>) {
		const node0 = values.node0 ?? PAGES;
		return [
			{ label: 'pages on node 0', value: String(node0) },
			{ label: 'pages on node 1', value: String(PAGES - node0) },
			{ label: 'remote reads', value: `${remoteReads(node0)} of ${HALF}` },
		];
	}

	// Geometry for the page strip.
	const W = 560;
	const H = 132;
	const BOX = 60;
	const GAP = 8;
	const X0 = 12;
	const ROW = 34;
	const boxX = (page: number) => X0 + page * (BOX + GAP);
	const CENTER = (page: number) => boxX(page) + BOX / 2;
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>First touch decides the node</h3>
		<p class="lede">
			A page lands on the node of whoever writes it first, not the node that allocates it or reads it
			most. Set how many pages node 0 initializes, and watch the remote reads.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const node0 = values.node0 ?? PAGES}
			<svg
				viewBox={`0 0 ${W} ${H}`}
				role="img"
				aria-label="Eight pages of a buffer, each coloured by the node that first wrote it, with the node that reads each page marked below"
			>
				{#each Array.from({ length: PAGES }, (_, i) => i) as page (page)}
					{@const home = homeNode(page, node0)}
					{@const reader = readerNode(page)}
					{@const remote = home !== reader}
					<text class="reader" x={CENTER(page)} y="20" text-anchor="middle">
						read by n{reader}
					</text>
					<rect
						x={boxX(page)}
						y={ROW}
						width={BOX}
						height="42"
						rx="4"
						class="page"
						style={`fill: ${home === 0 ? 'var(--chart-1)' : 'var(--chart-2)'}`}
						class:remote
					/>
					<text class="home" x={CENTER(page)} y={ROW + 26} text-anchor="middle">
						n{home}
					</text>
					{#if remote}
						<text class="warn" x={CENTER(page)} y={ROW + 62} text-anchor="middle">remote</text>
					{/if}
				{/each}
				<text class="note" x={X0} y={H - 6}>
					coloured by the first writer, the page's home node
				</text>
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		With node 0 writing all eight pages, node 1 reads its whole half from the far node: four remote
		accesses per pass. Split the initialization so each node writes its own half, and every read is
		local. The fix costs nothing but touching memory with the thread that will later use it.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.page {
		stroke: var(--die);
		stroke-width: 1.5;
	}
	.page.remote {
		stroke: var(--copper);
		stroke-width: 2.5;
	}
	.reader,
	.home {
		font-family: var(--font-data);
		font-size: 10px;
	}
	.reader {
		fill: var(--steel);
	}
	.home {
		fill: var(--die);
		font-size: 12px;
	}
	.warn {
		font-family: var(--font-data);
		font-size: 9px;
		fill: var(--copper);
	}
	.note {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
