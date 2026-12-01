<script lang="ts">
	/**
	 * The path a single read takes from a program down to a device, drawn as a
	 * chain. Every stage above the device is microseconds at most; the device is
	 * where the time goes. Costs are illustrative of a request that misses the
	 * page cache, so the device step is real.
	 */
	const stages = [
		{ name: 'application', cost: 'intent' },
		{ name: 'syscall', cost: '100s ns' },
		{ name: 'VFS', cost: '~1 µs' },
		{ name: 'block layer', cost: '~1 µs' },
		{ name: 'driver', cost: '~1 µs' },
		{ name: 'device', cost: '10s µs to ms' },
	];

	const BOX_W = 106;
	const GAP = 30;
	const H = 50;
	const Y = 74;
	const xOf = (i: number) => 14 + i * (BOX_W + GAP);
</script>

<figure class="schematic">
	<svg
		viewBox="0 0 810 170"
		role="img"
		aria-label="The read path as a chain: application to syscall to VFS to block layer to driver to device, with each stage's cost labelled"
	>
		<defs>
			<marker
				id="m2m-arrow-iopt"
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

		{#each stages as s, i (s.name)}
			{@const x = xOf(i)}
			<rect class="block" class:device={s.name === 'device'} x={x} y={Y} width={BOX_W} height={H} rx="7" />
			<text class="blabel" x={x + BOX_W / 2} y={Y + H / 2 + 4}>{s.name}</text>
			<text class="cost" x={x + BOX_W / 2} y={Y - 10}>{s.cost}</text>
			{#if i < stages.length - 1}
				<line
					class="wire"
					x1={x + BOX_W}
					y1={Y + H / 2}
					x2={x + BOX_W + GAP}
					y2={Y + H / 2}
					marker-end="url(#m2m-arrow-iopt)"
				/>
			{/if}
		{/each}

		<text class="note" x="14" y="152">
			user space on the left, kernel in the middle, hardware on the right. The two ends are the same
			request; only the device does real work in wall-clock time.
		</text>
	</svg>
	<figcaption>
		A read walks a fixed chain: the program calls into the kernel, the virtual file system resolves the
		file to blocks, the block layer schedules them, the driver talks to the controller, and the device
		moves the data. Each software step is a rounding error next to the last box.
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
	.block {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.6;
	}
	.block.device {
		fill: color-mix(in oklab, var(--copper) 14%, var(--die));
		stroke: var(--copper);
	}
	.blabel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.cost {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.note {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--steel);
	}
</style>
