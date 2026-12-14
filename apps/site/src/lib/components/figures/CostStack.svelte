<script lang="ts">
	/**
	 * Where a bill goes, as a horizontal breakdown. Egress is usually the surprise and
	 * often the largest line. Idle is drawn hatched inside compute, because it is not a
	 * separate charge, it is the share of the compute line spent on capacity that was
	 * paid for and not used. Illustrative monthly figures.
	 */
	const max = 900;
	const W = 620;
	const labelW = 96;
	const barMax = W - labelW - 90;
	const rows = [
		{ name: 'egress', cost: 900, cls: 'egress', note: 'the surprise' },
		{ name: 'compute', cost: 400, idle: 250, cls: 'compute', note: '250 idle' },
		{ name: 'storage', cost: 120, cls: 'storage', note: '' },
		{ name: 'requests', cost: 30, cls: 'req', note: '' },
	];
	const w = (c: number) => (c / max) * barMax;
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Where the bill goes</h3>
		<p class="lede">
			Four billed lines, in illustrative dollars. The hatched part of compute is the idle share,
			capacity paid for and not used. Egress is the line most often under-estimated.
		</p>
	</div>
	<svg viewBox={`0 0 ${W} 230`} role="img" aria-label="A horizontal bar breakdown of a monthly cloud bill: egress is the largest line, compute has an idle portion hatched, then storage and requests">
		<defs>
			<pattern id="idle" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
				<rect width="8" height="8" fill="color-mix(in oklab, var(--chart-2) 22%, var(--die))" />
				<line x1="0" y1="0" x2="0" y2="8" stroke="var(--chart-2)" stroke-width="2" />
			</pattern>
		</defs>
		{#each rows as r, i (r.name)}
			{@const y = 14 + i * 50}
			<text class="rname" x="0" y={y + 20}>{r.name}</text>
			<rect class="track" x={labelW} y={y} width={barMax} height="26" rx="5" />
			<rect class="bar {r.cls}" x={labelW} y={y} width={w(r.cost)} height="26" rx="5" />
			{#if r.idle}
				<rect class="idlebar" x={labelW} y={y} width={w(r.idle)} height="26" rx="5" />
			{/if}
			<text class="cost tabular" x={labelW + w(r.cost) + 8} y={y + 18}>${r.cost}</text>
			{#if r.note}
				<text class="note" x={labelW} y={y + 42}>{r.note}</text>
			{/if}
		{/each}
	</svg>
	<figcaption>
		The billed lines are what you see. The idle share inside compute is what you do not, and it is the
		same money whether or not anything is running. A first optimization pass usually finds the egress
		line can be reduced with caching or a different store, and the idle share with right-sizing or a
		schedule that turns non-production off. Both are invisible on a live dashboard, which is exactly
		why they are where the savings hide.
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
	.rname {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.track {
		fill: var(--sunken);
		stroke: var(--hairline);
	}
	.bar {
		stroke-width: 1;
	}
	.bar.egress {
		fill: color-mix(in oklab, var(--copper) 45%, var(--die));
		stroke: var(--copper);
	}
	.bar.compute {
		fill: color-mix(in oklab, var(--chart-2) 22%, var(--die));
		stroke: var(--chart-2);
	}
	.bar.storage {
		fill: color-mix(in oklab, var(--chart-4) 30%, var(--die));
		stroke: var(--chart-4);
	}
	.bar.req {
		fill: color-mix(in oklab, var(--chart-3) 30%, var(--die));
		stroke: var(--chart-3);
	}
	.idlebar {
		fill: url(#idle);
		stroke: var(--chart-2);
		stroke-width: 1;
	}
	.cost {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.note {
		font-family: var(--font-body);
		font-size: 9px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
