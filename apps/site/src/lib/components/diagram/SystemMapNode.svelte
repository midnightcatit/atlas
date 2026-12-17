<script lang="ts">
	/**
	 * One node on the design map. The node's role drives its shape: a service is a
	 * rounded rectangle, a store and a cache are drawn as a data cylinder, a queue
	 * as a slanted block, a client as a small pill, and an external system dashed.
	 * An annotation node is free text (a data model, a caveat) with no role chip.
	 *
	 * The shape is an inline SVG drawn behind the content, so it stays crisp and
	 * reads at any zoom. The content lays the node out and is what the layout
	 * engine measures; the SVG follows that measured box and, because it sits
	 * behind, never clips the text. Its fill and stroke come from the same tokens
	 * the card used to draw with, so light and dark both hold.
	 *
	 * A node that names a component (`design`) carries a drill chip that opens
	 * that component's own page, the same drill the concept map offers as a
	 * child-graph link. Hover and focus highlight comes from context, not from the
	 * node data, so hovering one node never rebuilds the node objects.
	 */
	import { getContext } from 'svelte';
	import { Handle, Position, type NodeProps, type Node } from '@xyflow/svelte';
	import type { DesignGraphNode } from '@m2m/curriculum';
	import { GRAPH_FOCUS, type GraphFocus } from './focus';
	import { GRAPH_TRACE, NO_TRACE, type GraphTrace } from './traceContext';
	import { silhouette, type ShapeKey } from './silhouette';

	type MapNodeData = { node: DesignGraphNode };

	let { id, data, sourcePosition, targetPosition }: NodeProps<Node<MapNodeData>> = $props();

	const fallback: GraphFocus = {
		activeId: null,
		focusedId: null,
		isNeighbor: () => false,
		isEdgeActive: () => false,
		isEdgeDimmed: () => false,
		setLocalFocus: () => {},
		clearLocalFocus: () => {},
	};
	const focus = getContext<GraphFocus>(GRAPH_FOCUS) ?? fallback;
	const trace = getContext<GraphTrace>(GRAPH_TRACE) ?? NO_TRACE;

	const node = $derived<DesignGraphNode>(data.node);
	const role = $derived(node.role ?? 'service');
	const isAnnotation = $derived(Boolean(node.annotation));
	const shapeKey = $derived<ShapeKey>(isAnnotation ? 'annotation' : role);
	const active = $derived(focus.activeId === id);
	const neighbor = $derived(!active && focus.activeId !== null && focus.isNeighbor(id));
	const dimmed = $derived(focus.focusedId !== null && focus.focusedId !== id);
	const traced = $derived(!isAnnotation && trace.nodeId === id);
	const drillHref = $derived(node.design ? `/design/${node.design}` : null);
	const label = $derived(
		`${node.label}, ${isAnnotation ? 'annotation' : role}${
			node.note ? `. ${node.note}` : ''
		}${drillHref ? `. Opens the ${node.design} design` : ''}`,
	);

	// The node's measured box, in pixels. The content drives it and the layout
	// engine reads it; the SVG only follows it.
	let w = $state(0);
	let h = $state(0);
	const shape = $derived(silhouette(shapeKey, w, h));
</script>

<div
	class="sg-node"
	class:is-annotation={isAnnotation}
	data-role={isAnnotation ? 'annotation' : role}
	style="--g-rail: var(--role-{isAnnotation ? 'annotation' : role})"
>
	<Handle
		type="target"
		position={targetPosition ?? Position.Top}
		isConnectable={false}
		style="opacity:0"
	/>
	<div
		class="card"
		class:is-active={active}
		class:is-neighbor={neighbor}
		class:is-dimmed={dimmed}
		class:is-traced={traced}
		role="group"
		aria-label={label}
		bind:clientWidth={w}
		bind:clientHeight={h}
		onmouseenter={() => focus.setLocalFocus(id)}
		onmouseleave={() => focus.clearLocalFocus(id)}
	>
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
		<div class="content">
			{#if isAnnotation}
				<span class="anno">{node.label}</span>
				{#if node.note}<span class="note mono">{node.note}</span>{/if}
			{:else}
				<span class="top">
					<span class="chip">{role}</span>
					{#if node.design}
						<a class="drill" href={drillHref} title={`Open the ${node.design} design`}>
							<span class="drill-dot" aria-hidden="true"></span>{node.design}
						</a>
					{/if}
				</span>
				<span class="label">{node.label}</span>
				{#if node.note}<span class="note">{node.note}</span>{/if}
				{#if node.responsibilities?.length}
					<ul class="resp">
						{#each node.responsibilities as r (r)}
							<li>{r}</li>
						{/each}
					</ul>
				{/if}
			{/if}
		</div>
	</div>
	<Handle
		type="source"
		position={sourcePosition ?? Position.Bottom}
		isConnectable={false}
		style="opacity:0"
	/>
</div>

<style>
	.sg-node {
		--role-client: var(--chart-8);
		--role-service: var(--chart-1);
		--role-store: var(--chart-3);
		--role-cache: var(--chart-2);
		--role-queue: var(--chart-6);
		--role-external: var(--steel);
		--role-annotation: var(--copper);
		position: relative;
		display: flex;
		width: fit-content;
	}

	.card {
		position: relative;
		min-width: 9rem;
		max-width: 15rem;
		padding: 9px 11px;
		color: var(--g-ink);
		text-align: left;
	}

	/* The silhouette behind the content. Its fill and stroke are the card's old
	   background and border, from the same tokens, so both themes hold. */
	.shape {
		position: absolute;
		inset: 0;
		z-index: 0;
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
		filter: drop-shadow(0 1px 1.5px rgba(15, 18, 24, 0.1));
	}
	.shape .fill {
		fill: var(--g-surface);
		stroke: var(--g-hairline);
		stroke-width: 1;
	}
	.shape .rim {
		fill: none;
		stroke: var(--g-hairline);
		stroke-width: 1;
	}
	/* The highlight ring: the node's own outline, stroked in the role colour and
	   revealed on hover, focus and the play walk. */
	.shape .ring {
		fill: none;
		stroke: var(--g-rail);
		stroke-width: 3;
		opacity: 0;
	}

	/* The role drives the shape, so a map can be read before it is read: a pill
	   for a client, a data cylinder for a store and a cache, a slanted block for a
	   queue, a plain rounded rectangle for a service, a dashed box for an external
	   or an annotation. The padding clears the silhouette at every size. */
	[data-role='client'] .card {
		min-width: 7rem;
		padding-inline: 18px;
	}
	[data-role='store'] .card,
	[data-role='cache'] .card {
		padding-top: 21px;
		padding-bottom: 13px;
	}
	[data-role='cache'] .shape .fill,
	[data-role='cache'] .shape .rim {
		stroke-dasharray: 5 4;
	}
	[data-role='queue'] .card {
		padding-inline: 19px;
	}
	[data-role='external'] .shape .fill {
		stroke-dasharray: 5 4;
	}
	[data-role='annotation'] .card {
		padding-inline: 12px;
	}
	[data-role='annotation'] .shape .fill {
		stroke-dasharray: 5 4;
		fill: color-mix(in oklab, var(--g-surface) 92%, var(--role-annotation));
	}

	.content {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}

	.top {
		display: flex;
		align-items: center;
		gap: 6px;
		flex-wrap: wrap;
	}

	.chip {
		padding: 1px 7px;
		border-radius: 999px;
		background: color-mix(in oklab, var(--g-rail) 16%, var(--g-surface));
		color: color-mix(in oklab, var(--g-rail) 70%, var(--g-ink));
		font-family: var(--font-data);
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 0.06em;
		line-height: 1.5;
		text-transform: uppercase;
	}

	.drill {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		border: 1px solid color-mix(in oklab, var(--g-rail) 55%, var(--g-hairline));
		border-radius: 999px;
		padding: 1px 7px;
		font-family: var(--font-data);
		font-size: 10px;
		line-height: 1.5;
		color: color-mix(in oklab, var(--g-rail) 72%, var(--g-ink));
	}
	.drill:hover {
		background: color-mix(in oklab, var(--g-rail) 12%, var(--g-surface));
	}
	.drill-dot {
		width: 5px;
		height: 5px;
		border-radius: 999px;
		background: var(--g-rail);
	}

	.label {
		display: block;
		font-size: 13px;
		font-weight: 500;
		line-height: 1.25;
	}
	.anno {
		display: block;
		font-family: var(--font-data);
		font-size: 11px;
		line-height: 1.4;
	}

	.note {
		display: block;
		color: var(--g-note);
		font-size: 11px;
		line-height: 1.35;
	}
	.note.mono {
		font-family: var(--font-data);
	}

	.resp {
		list-style: none;
		margin: 2px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
		font-size: 11px;
		line-height: 1.35;
		color: var(--g-note);
	}
	.resp li::before {
		content: '·';
		margin-right: 5px;
		color: var(--g-rail);
	}

	.card.is-active .shape .ring {
		opacity: 1;
		stroke-width: 5;
	}
	.card.is-neighbor .shape .ring {
		opacity: 0.6;
	}
	/* The play control's current stop: a signal ring, distinct from the hover
	   ring, so the walk and a pointer hover never read as the same thing. */
	.card.is-traced .shape .ring {
		opacity: 1;
		stroke: var(--signal);
		stroke-width: 5;
	}
	.card.is-dimmed {
		opacity: 0.28;
	}
	.card.is-dimmed .shape {
		filter: none;
	}
	.drill:focus-visible {
		outline: 2px solid var(--g-rail);
		outline-offset: 2px;
	}
</style>
