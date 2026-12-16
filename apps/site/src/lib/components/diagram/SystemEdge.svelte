<script lang="ts">
	/**
	 * One edge on the design map: the smooth-step line, its arrow, and the
	 * interface written on it. The label position comes from the map, which
	 * places every label clear of the nodes and of the other labels, so this edge
	 * just draws what it is told.
	 */
	import { BaseEdge, getSmoothStepPath, type EdgeProps } from '@xyflow/svelte';

	type EdgeData = { anchor?: { x: number; y: number } };

	let {
		id,
		sourceX,
		sourceY,
		targetX,
		targetY,
		sourcePosition,
		targetPosition,
		label,
		labelStyle,
		markerStart,
		markerEnd,
		style,
		data,
	}: EdgeProps = $props();

	const [path, midX, midY] = $derived(
		getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition }),
	);
	const anchor = $derived((data as EdgeData | undefined)?.anchor ?? { x: midX, y: midY });
</script>

<BaseEdge
	{id}
	{path}
	labelX={anchor.x}
	labelY={anchor.y}
	{label}
	{labelStyle}
	{markerStart}
	{markerEnd}
	{style}
/>
