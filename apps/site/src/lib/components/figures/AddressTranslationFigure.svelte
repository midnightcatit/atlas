<script lang="ts">
	/**
	 * Address translation, drawn. A 32-bit virtual address is cut into a virtual
	 * page number and an offset. The page number indexes the page table and comes
	 * back as a frame number; the offset passes through untouched. The physical
	 * address is the frame number followed by the same offset bits.
	 */
</script>

<figure class="schematic">
	<svg
		viewBox="0 0 620 360"
		role="img"
		aria-label="A virtual address split into virtual page number and offset, mapped through a page table to a physical address"
	>
		<defs>
			<marker
				id="m2m-arrow-at"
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
		<text class="field-title" x="40" y="30">virtual address</text>
		<rect class="seg vpn" x="40" y="40" width="360" height="44" rx="6" />
		<text class="seg-label" x="220" y="60">virtual page number</text>
		<text class="seg-sub" x="220" y="76">bits 31..12</text>
		<rect class="seg off" x="400" y="40" width="180" height="44" rx="6" />
		<text class="seg-label" x="490" y="60">offset</text>
		<text class="seg-sub" x="490" y="76">bits 11..0</text>

		<!-- page number down to the table -->
		<line class="wire" x1="220" y1="84" x2="220" y2="130" marker-end="url(#m2m-arrow-at)" />
		<text class="edge" x="230" y="112">index</text>

		<!-- page table -->
		<rect class="block" x="40" y="132" width="280" height="150" rx="8" />
		<text class="block-title" x="180" y="152">page table</text>
		<rect class="row" x="52" y="164" width="256" height="22" rx="3" />
		<text class="cell" x="64" y="180">page 0</text>
		<text class="cell num" x="296" y="180">frame 12</text>
		<rect class="row" x="52" y="192" width="256" height="22" rx="3" />
		<text class="cell" x="64" y="208">page 1</text>
		<text class="cell num" x="296" y="208">frame 7</text>
		<rect class="row hot" x="52" y="220" width="256" height="22" rx="3" />
		<text class="cell" x="64" y="236">page 2</text>
		<text class="cell num" x="296" y="236">frame 41</text>
		<rect class="row" x="52" y="248" width="256" height="22" rx="3" />
		<text class="cell" x="64" y="264">page 3</text>
		<text class="cell num" x="296" y="264">not present</text>

		<!-- frame down to the physical address -->
		<line class="wire" x1="180" y1="282" x2="180" y2="298" marker-end="url(#m2m-arrow-at)" />
		<text class="edge" x="190" y="296">frame</text>

		<!-- physical address -->
		<text class="field-title" x="40" y="292">physical address</text>
		<rect class="seg frame" x="40" y="300" width="360" height="44" rx="6" />
		<text class="seg-label" x="220" y="320">frame number</text>
		<text class="seg-sub" x="220" y="336">bits 31..12</text>
		<rect class="seg off" x="400" y="300" width="180" height="44" rx="6" />
		<text class="seg-label" x="490" y="320">offset</text>
		<text class="seg-sub" x="490" y="336">bits 11..0</text>

		<!-- the offset passes through unchanged -->
		<line class="passthrough" x1="490" y1="84" x2="490" y2="300" />
		<text class="edge" x="500" y="196">offset unchanged</text>
	</svg>
	<figcaption>
		The page number is the part that gets translated; the offset is copied straight through. The same
		split, with a wider page number, is what a 64-bit machine walks through four levels.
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
		max-width: 40rem;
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
	.seg {
		stroke-width: 1.6;
	}
	.seg.vpn {
		fill: color-mix(in oklab, var(--signal) 16%, var(--die));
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
	.seg-label {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.seg-sub {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.cell {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
		text-anchor: start;
	}
	.cell.num {
		text-anchor: end;
		fill: var(--steel);
	}
	.edge {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: start;
	}
</style>
