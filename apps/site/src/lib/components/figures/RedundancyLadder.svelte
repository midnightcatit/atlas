<script lang="ts">
	/**
	 * The redundancy ladder. Each rung survives one more kind of failure and costs
	 * more to run. The point is not that higher is better, it is that the failure you
	 * are paying to survive should be the failure you actually see.
	 */
	const rungs = [
		{ name: 'one process', survives: 'nothing', cost: '1x', cls: 'r1' },
		{ name: 'one machine', survives: 'a crashed process', cost: '1x', cls: 'r2' },
		{ name: 'two zones', survives: 'a lost zone', cost: '2x', cls: 'r3' },
		{ name: 'two regions', survives: 'a lost region', cost: '3x+', cls: 'r4' },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The redundancy ladder</h3>
		<p class="lede">
			Each rung survives one more kind of failure, at a higher run cost and often with more
			latency. Most systems should sit near the middle, on the failure they actually see.
		</p>
	</div>
	<svg viewBox="0 0 660 300" role="img" aria-label="Four rungs of redundancy: one process, one machine, two zones, and two regions, each surviving a larger failure at a higher cost">
		{#each rungs as r, i (r.name)}
			{@const x = 12 + i * 162}
			<g transform={`translate(${x}, 14)`}>
				<rect class="rung {r.cls}" x="0" y="0" width="150" height="256" rx="10" />
				<text class="rname" x="14" y="30">{r.name}</text>
				<!-- nodes -->
				{#if i === 0}
					<circle class="node live" cx="75" cy="78" r="16" />
					<circle class="node live" cx="75" cy="112" r="16" />
				{:else if i === 1}
					<rect class="box" x="40" y="58" width="70" height="74" rx="8" />
					<circle class="node live" cx="75" cy="78" r="10" />
					<circle class="node live" cx="75" cy="108" r="10" />
				{:else if i === 2}
					<rect class="zone" x="30" y="58" width="42" height="74" rx="6" />
					<rect class="zone" x="80" y="58" width="42" height="74" rx="6" />
					<circle class="node live" cx="51" cy="86" r="9" />
					<circle class="node live" cx="101" cy="86" r="9" />
					<text class="zonelbl" x="51" y="122" text-anchor="middle">Z</text>
					<text class="zonelbl" x="101" y="122" text-anchor="middle">Z</text>
				{:else}
					<rect class="region" x="26" y="54" width="46" height="82" rx="6" />
					<rect class="region" x="78" y="54" width="46" height="82" rx="6" />
					<text class="zonelbl" x="49" y="100" text-anchor="middle">R</text>
					<text class="zonelbl" x="101" y="100" text-anchor="middle">R</text>
					<text class="link" x="75" y="150" text-anchor="middle">cross-region link</text>
				{/if}
				<line class="sep" x1="14" y1="170" x2="136" y2="170" />
				<text class="kv" x="14" y="192">survives</text>
				<text class="val" x="14" y="210">{r.survives}</text>
				<text class="kv" x="14" y="238">cost</text>
				<text class="val cost" x="14" y="256">{r.cost}</text>
			</g>
		{/each}
	</svg>
	<figcaption>
		The first rung is a single point of failure by definition. The second survives a crash but not
		the machine. The third survives the loss of a whole zone, which is the level most production
		systems need. The fourth survives a region, which is rare enough that the money is often better
		spent on testing the failover you already have.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.8rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.6rem auto 0;
	}
	.rung {
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
		fill: var(--sunken);
	}
	.r1 { fill: color-mix(in oklab, var(--copper) 12%, var(--die)); }
	.r2 { fill: color-mix(in oklab, var(--chart-6) 12%, var(--die)); }
	.r3 { fill: color-mix(in oklab, var(--signal) 12%, var(--die)); }
	.r4 { fill: color-mix(in oklab, var(--chart-4) 12%, var(--die)); }
	.rname {
		font-family: var(--font-display);
		font-size: 12.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.node {
		fill: color-mix(in oklab, var(--signal) 30%, var(--die));
		stroke: var(--signal);
		stroke-width: 1.2;
	}
	.box {
		fill: none;
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
	}
	.zone,
	.region {
		fill: none;
		stroke: var(--chart-2);
		stroke-width: 1.2;
		stroke-dasharray: 3 2;
	}
	.region {
		stroke: var(--chart-4);
	}
	.zonelbl {
		font-family: var(--font-data);
		font-size: 9px;
		fill: var(--steel);
	}
	.link {
		font-family: var(--font-body);
		font-size: 8px;
		fill: var(--steel);
	}
	.sep {
		stroke: var(--hairline);
		stroke-width: 1;
	}
	.kv {
		font-family: var(--font-data);
		font-size: 8px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		fill: var(--steel);
	}
	.val {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--ink);
	}
	.cost {
		font-family: var(--font-data);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
