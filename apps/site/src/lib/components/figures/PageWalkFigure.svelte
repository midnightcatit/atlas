<script lang="ts">
	/**
	 * A two-level page walk, drawn. On a TLB miss the hardware reads the top-level
	 * table, then a second-level table, then the entry that holds the frame. Each
	 * level is a memory read, so the walk is a chain of dependent loads. The offset
	 * still passes through untouched.
	 */
</script>

<figure class="schematic">
	<svg
		viewBox="0 0 640 380"
		role="img"
		aria-label="A two-level page table walk from the virtual address through the L1 table and L2 table to the physical frame"
	>
		<defs>
			<marker
				id="m2m-arrow-pw"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="7"
				markerHeight="7"
				orient="auto-start-reverse"
			>
				<path d="M0 0 L10 5 L0 10 z" fill="var(--steel)" />
			</marker>
		</defs>

		<!-- virtual address -->
		<text class="field-title" x="40" y="28">virtual address</text>
		<rect class="seg l1" x="40" y="36" width="180" height="44" rx="6" />
		<text class="seg-label" x="130" y="62">L1 index</text>
		<rect class="seg l2" x="220" y="36" width="180" height="44" rx="6" />
		<text class="seg-label" x="310" y="62">L2 index</text>
		<rect class="seg off" x="400" y="36" width="200" height="44" rx="6" />
		<text class="seg-label" x="500" y="62">offset</text>

		<!-- CR3 base register -->
		<rect class="block cr3" x="40" y="120" width="110" height="44" rx="6" />
		<text class="blabel" x="95" y="140">CR3</text>
		<text class="bsub" x="95" y="155">table base</text>

		<!-- L1 table -->
		<rect class="block" x="170" y="110" width="150" height="110" rx="8" />
		<text class="block-title" x="245" y="128">L1 table</text>
		<rect class="row" x="182" y="138" width="126" height="22" rx="3" />
		<text class="cell" x="192" y="154">entry 0</text>
		<rect class="row hot" x="182" y="166" width="126" height="22" rx="3" />
		<text class="cell" x="192" y="182">entry 2</text>
		<rect class="row" x="182" y="194" width="126" height="22" rx="3" />
		<text class="cell" x="192" y="210">entry 3</text>

		<!-- L2 table -->
		<rect class="block" x="360" y="110" width="150" height="110" rx="8" />
		<text class="block-title" x="435" y="128">L2 table</text>
		<rect class="row" x="372" y="138" width="126" height="22" rx="3" />
		<text class="cell" x="382" y="154">entry 0</text>
		<rect class="row" x="372" y="166" width="126" height="22" rx="3" />
		<text class="cell" x="382" y="182">entry 1</text>
		<rect class="row hot" x="372" y="194" width="126" height="22" rx="3" />
		<text class="cell" x="382" y="210">entry 5</text>

		<!-- frame -->
		<rect class="block frame" x="360" y="248" width="150" height="44" rx="6" />
		<text class="blabel" x="435" y="268">frame 41</text>
		<text class="bsub" x="435" y="283">present, writable</text>

		<!-- flow -->
		<line class="wire" x1="150" y1="142" x2="168" y2="142" marker-end="url(#m2m-arrow-pw)" />
		<text class="edge" x="159" y="134">read 1</text>
		<line class="wire" x1="320" y1="142" x2="358" y2="142" marker-end="url(#m2m-arrow-pw)" />
		<text class="edge" x="339" y="134">read 2</text>
		<line class="wire" x1="435" y1="220" x2="435" y2="246" marker-end="url(#m2m-arrow-pw)" />
		<text class="edge" x="445" y="238">entry</text>
		<path class="wire" d="M435 292 L435 304 L220 304 L220 314" marker-end="url(#m2m-arrow-pw)" />

		<!-- physical address -->
		<text class="field-title" x="40" y="308">physical address</text>
		<rect class="seg frame" x="40" y="316" width="360" height="44" rx="6" />
		<text class="seg-label" x="220" y="342">frame number</text>
		<rect class="seg off" x="400" y="316" width="200" height="44" rx="6" />
		<text class="seg-label" x="500" y="342">offset</text>

		<!-- offset passes through -->
		<line class="passthrough" x1="550" y1="80" x2="550" y2="316" />
		<text class="edge" x="558" y="200">offset unchanged</text>
	</svg>
	<figcaption>
		Two dependent reads find the entry, and the entry holds the frame. A four-level table on 64-bit x86
		chains four reads instead of two, which is why the TLB exists to skip the walk entirely.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.8rem 1rem 0.6rem;
	}
	.schematic svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 42rem;
		margin: 0 auto;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
		text-align: center;
	}
	.wire {
		stroke: var(--steel);
		stroke-width: 1.5;
		fill: none;
	}
	.passthrough {
		stroke: var(--copper);
		stroke-width: 1.4;
		stroke-dasharray: 5 4;
	}
	.block {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.6;
	}
	.block.cr3 {
		fill: color-mix(in oklab, var(--clock) 14%, var(--die));
		stroke: var(--clock);
	}
	.block.frame {
		fill: color-mix(in oklab, var(--chart-4) 16%, var(--die));
		stroke: var(--chart-4);
	}
	.seg {
		stroke-width: 1.6;
	}
	.seg.l1 {
		fill: color-mix(in oklab, var(--signal) 16%, var(--die));
		stroke: var(--signal);
	}
	.seg.l2 {
		fill: color-mix(in oklab, var(--signal) 10%, var(--die));
		stroke: var(--signal);
	}
	.seg.off {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
	}
	.seg.frame {
		fill: color-mix(in oklab, var(--chart-4) 16%, var(--die));
		stroke: var(--chart-4);
	}
	.row {
		fill: var(--die);
		stroke: var(--hairline);
		stroke-width: 1;
	}
	.row.hot {
		fill: color-mix(in oklab, var(--copper) 18%, var(--die));
		stroke: var(--copper);
	}
	.field-title {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
		text-anchor: start;
	}
	.block-title {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.blabel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.bsub {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.seg-label {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.cell {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
		text-anchor: start;
	}
	.edge {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: start;
	}
</style>
