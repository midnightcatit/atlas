<script lang="ts">
	/**
	 * The three isolation boundaries as three panels. A virtual machine is fenced by
	 * a hypervisor, a container by kernel namespaces and cgroups, a function by the
	 * platform sandbox. The thicker the line, the stronger the wall and the more it
	 * costs to build and to cross.
	 */
	const W = 600;
	const H = 300;

	const panels = [
		{
			x: 20,
			title: 'Virtual machine',
			boundary: 'hypervisor',
			note: 'own guest OS',
			wall: 4,
			shared: 'physical host',
		},
		{
			x: 210,
			title: 'Container',
			boundary: 'namespaces and cgroups',
			note: 'own app and libs',
			wall: 2.5,
			shared: 'shared host kernel',
		},
		{
			x: 400,
			title: 'Function',
			boundary: 'platform sandbox',
			note: 'own handler',
			wall: 1.5,
			shared: 'shared runtime and host',
		},
	];
	const w = 180;
</script>

<figure class="diagram">
	<div class="chart-head">
		<p class="eyebrow">Diagram</p>
		<h3>Three walls, from thick to thin</h3>
		<p class="lede">The stronger the boundary, the more it costs to build and to cross.</p>
	</div>

	<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Isolation boundaries for virtual machines, containers and functions">
		{#each panels as p (p.title)}
			<text x={p.x + w / 2} y="22" text-anchor="middle" class="title">{p.title}</text>

			<rect x={p.x} y="40" width={w} height="90" rx="6" fill="var(--copper)" opacity="0.85" />
			<text x={p.x + w / 2} y="90" text-anchor="middle" class="inside">{p.note}</text>

			<line
				x1={p.x}
				y1="132"
				x2={p.x + w}
				y2="132"
				stroke="var(--ink)"
				stroke-width={p.wall}
			/>
			<text x={p.x + w / 2} y="150" text-anchor="middle" class="boundary">{p.boundary}</text>

			<rect x={p.x} y="162" width={w} height="80" rx="6" fill="var(--chart-8)" opacity="0.28" />
			<text x={p.x + w / 2} y="207" text-anchor="middle" class="shared">{p.shared}</text>
		{/each}

		<text x={W / 2} y="278" text-anchor="middle" class="foot">
			top: what you own. bottom: what is shared with other tenants.
		</text>
	</svg>

	<figcaption>
		The hypervisor gives each virtual machine its own pretend hardware, which is the strongest of
		the three and the reason a VM is the boundary you reach for when you do not trust the code. A
		container shares the host kernel, so it is lighter and faster but a kernel bug is a wider
		blast radius. A function is isolated by the platform, which may be a micro virtual machine or a
		language sandbox. Stronger isolation costs more to start, which is the same trade as everywhere
		else.
	</figcaption>
</figure>

<style>
	.diagram {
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
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.title {
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 600;
		fill: var(--ink);
	}
	.inside,
	.shared {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.boundary {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	.foot {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
