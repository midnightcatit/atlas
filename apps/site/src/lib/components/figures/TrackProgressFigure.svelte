<script lang="ts">
	import { allModules, tracks } from '@m2m/curriculum';
	import { trackColor } from '$lib/tokens';

	/**
	 * Coverage across the spine, drawn: one bar per track, filled by how many of its
	 * modules are built. Custom SVG in the site palette, the same hand-drawn style as
	 * the module figures, so the concept map carries a chart and not just a tree.
	 */
	const rows = tracks.map((t) => ({
		slug: t.slug,
		title: t.title,
		built: t.modules.filter((m) => m.status === 'built').length,
		total: t.modules.length,
	}));
	const built = allModules.filter((m) => m.status === 'built').length;
	const total = allModules.length;
</script>

<figure class="chart">
	<div class="head">
		<p class="eyebrow">Chart</p>
		<h3>Coverage across the spine</h3>
		<p class="lede">
			{built} of {total} modules built, by track. Depth first: the low tracks fill before the high
			ones.
		</p>
	</div>

	<svg viewBox="0 0 480 176" role="img" aria-label={`Coverage by track: ${rows.map((r) => `${r.title} ${r.built} of ${r.total}`).join(', ')}`}>
		{#each rows as r, i (r.slug)}
			{@const y = 10 + i * 40}
			<text class="name" x="0" y={y + 13}>{r.title}</text>
			<rect class="bg" x="150" y={y} width="270" height="18" rx="4" />
			<rect
				class="fill"
				x="150"
				y={y}
				width={r.total ? Math.max((r.built / r.total) * 270, r.built ? 6 : 0) : 0}
				height="18"
				rx="4"
				style={`fill: ${trackColor(r.slug)}`}
			/>
			<text class="count tabular" x="428" y={y + 13}>{r.built}/{r.total}</text>
		{/each}
	</svg>

	<figcaption>
		Every bar is generated from the curriculum spine, so the chart and the map can never disagree.
		As modules land, the bars fill in place.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 0 0 2rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.6rem;
		font-size: 0.86rem;
		color: var(--steel);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 38rem;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.name {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.bg {
		fill: var(--sunken);
	}
	.count {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
</style>
