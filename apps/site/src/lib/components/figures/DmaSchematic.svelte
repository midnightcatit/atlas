<script lang="ts">
	/**
	 * Two ways to move data between a device and memory. Top: programmed I/O, where
	 * the CPU runs a loop and copies every word itself, so it is busy for the whole
	 * transfer. Bottom: DMA, where the CPU programs a small descriptor and the DMA
	 * engine moves the bytes while the CPU goes back to work. The shaded boxes are
	 * the part that is busy during the transfer.
	 */
</script>

<figure class="schematic">
	<svg
		viewBox="0 0 640 340"
		role="img"
		aria-label="Two panels: programmed I/O where the CPU copies every byte, and DMA where the DMA engine moves the data and the CPU only writes a descriptor"
	>
		<defs>
			<marker
				id="m2m-arrow-dma"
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

		<!-- Panel 1: programmed I/O -->
		<text class="panel" x="20" y="24">programmed I/O: the CPU copies every word</text>
		<rect class="busy" x="20" y="38" width="280" height="20" rx="4" />
		<text class="busylabel" x="160" y="52">CPU busy for the whole transfer</text>

		<rect class="block cpu" x="40" y="80" width="110" height="52" rx="7" />
		<text class="blabel" x="95" y="110">CPU</text>
		<rect class="block" x="250" y="80" width="110" height="52" rx="7" />
		<text class="blabel" x="305" y="110">device</text>
		<rect class="block" x="455" y="80" width="120" height="52" rx="7" />
		<text class="blabel" x="515" y="110">memory</text>

		<line class="wire" x1="250" y1="98" x2="150" y2="98" marker-end="url(#m2m-arrow-dma)" />
		<line class="wire" x1="150" y1="116" x2="455" y2="116" marker-end="url(#m2m-arrow-dma)" />
		<text class="edge" x="200" y="92">read</text>
		<text class="edge" x="300" y="132">copy</text>

		<!-- Divider -->
		<line class="hair" x1="20" y1="168" x2="620" y2="168" />

		<!-- Panel 2: DMA -->
		<text class="panel" x="20" y="196">DMA: the engine copies, the CPU programs a descriptor</text>
		<rect class="idle" x="20" y="210" width="110" height="18" rx="4" />
		<text class="busylabel" x="34" y="223">CPU idle</text>
		<rect class="busy" x="140" y="210" width="180" height="18" rx="4" />
		<text class="busylabel" x="152" y="223">DMA engine busy</text>

		<rect class="block cpu" x="40" y="250" width="110" height="52" rx="7" />
		<text class="blabel" x="95" y="280">CPU</text>
		<rect class="block engine" x="250" y="250" width="110" height="52" rx="7" />
		<text class="blabel" x="305" y="274">DMA</text>
		<text class="blabel2" x="305" y="290">engine</text>
		<rect class="block" x="455" y="250" width="120" height="52" rx="7" />
		<text class="blabel" x="515" y="280">memory</text>

		<line class="wire" x1="150" y1="268" x2="250" y2="268" marker-end="url(#m2m-arrow-dma)" />
		<text class="edge" x="200" y="262">descriptor</text>
		<line class="wire" x1="360" y1="268" x2="455" y2="268" marker-end="url(#m2m-arrow-dma)" />
		<text class="edge" x="408" y="262">bytes</text>
		<text class="edge" x="305" y="322">one setup, then no CPU per byte</text>
	</svg>
	<figcaption>
		Programmed I/O is simple and wastes the CPU: it spins on the device and copies each word by hand.
		DMA adds an engine that can reach memory on its own, so the CPU writes a descriptor (where, how much,
		toward which device), starts it, and does something useful while the transfer runs.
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
	}
	.wire {
		stroke: var(--steel);
		stroke-width: 1.5;
	}
	.hair {
		stroke: var(--hairline);
		stroke-width: 1;
	}
	.block {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.6;
	}
	.block.cpu {
		fill: color-mix(in oklab, var(--copper) 14%, var(--die));
		stroke: var(--copper);
	}
	.block.engine {
		fill: color-mix(in oklab, var(--signal) 14%, var(--die));
		stroke: var(--signal);
	}
	.busy {
		fill: color-mix(in oklab, var(--copper) 22%, var(--die));
	}
	.idle {
		fill: color-mix(in oklab, var(--signal) 14%, var(--die));
	}
	.busylabel {
		font-family: var(--font-body);
		font-size: 10px;
		fill: var(--ink);
	}
	.blabel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.blabel2 {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.panel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.edge {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
	}
</style>
