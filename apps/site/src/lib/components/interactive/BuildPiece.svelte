<script lang="ts">
	/**
	 * One piece on the build-your-own canvas. It reuses the design map's role
	 * silhouettes, so a client reads as a pill, a store and a cache as a data
	 * cylinder, a queue as a slanted block, and the rest as rounded or dashed
	 * boxes, the same shapes the rest of the site draws. The shape is an inline SVG
	 * behind the content, measured from the card so it stays crisp at any size.
	 */
	import { silhouette } from '$lib/components/diagram/silhouette';
	import { KIND_COLOR, KIND_LABEL, KIND_SHAPE, type BuildPiece } from './buildModel';

	let { piece, pulse = 0 }: { piece: BuildPiece; pulse?: number } = $props();

	let w = $state(0);
	let h = $state(0);
	const shape = $derived(silhouette(KIND_SHAPE[piece.kind], w, h));
</script>

<div class="piece" data-role={piece.kind} style="--role: {KIND_COLOR[piece.kind]}; --pulse: {pulse}">
	<div class="card" bind:clientWidth={w} bind:clientHeight={h}>
		<svg
			class="shape"
			viewBox={`0 0 ${w} ${h}`}
			preserveAspectRatio="none"
			aria-hidden="true"
			focusable="false"
		>
			<path class="ring" d={shape.outline} />
			<path class="fill" d={shape.outline} />
			{#if shape.rim}<path class="rim" d={shape.rim} />{/if}
		</svg>
		<span class="body">
			<span class="name">{piece.label}</span>
			<span class="kind">{KIND_LABEL[piece.kind]}</span>
		</span>
	</div>
</div>

<style>
	.piece {
		width: 100%;
		height: 100%;
	}
	.card {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		padding: 9px 12px;
		color: var(--ink);
		text-align: center;
	}
	.shape {
		position: absolute;
		inset: 0;
		z-index: 0;
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.shape .fill {
		fill: color-mix(in oklab, var(--die) 92%, var(--role));
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	.shape .rim {
		fill: none;
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	/* The role ring: quiet at rest, it carries the placement pulse. */
	.shape .ring {
		fill: none;
		stroke: var(--role);
		stroke-width: 3;
		opacity: calc(var(--pulse) * 0.9);
	}

	/* The padding clears the silhouette: a cylinder needs room for its lid, a
	   queue and a client need room for their slanted or rounded edges. */
	[data-role='store'] .card,
	[data-role='cache'] .card {
		padding-top: 18px;
		padding-bottom: 12px;
	}
	[data-role='queue'] .card {
		padding-inline: 16px;
	}
	[data-role='client'] .card {
		padding-inline: 16px;
	}
	[data-role='cache'] .shape .fill,
	[data-role='cache'] .shape .rim,
	[data-role='cdn'] .shape .fill,
	[data-role='external'] .shape .fill {
		stroke-dasharray: 5 4;
	}

	.body {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
	}
	.name {
		font-size: 12px;
		font-weight: 500;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.kind {
		font-family: var(--font-data);
		font-size: 9px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
	}
</style>
