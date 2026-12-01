<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The three segments of a satellite navigation system. The satellites carry the
	 * clocks and broadcast the time; the ground control network tracks them, works out
	 * their orbits and clock errors, and uploads the corrections; the receiver listens,
	 * measures the travel time, and solves for its own position and its own clock.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'space', label: 'Space segment' },
			{ id: 'control', label: 'Control segment' },
			{ id: 'link', label: 'Signal' },
			{ id: 'user', label: 'User segment' },
		],
		nodes: [
			{ id: 'sat', label: 'satellites with atomic clocks', group: 'space', color: 'var(--signal)' },
			{ id: 'broadcast', label: 'broadcast time, orbit, clock', group: 'space', color: 'var(--clock)' },
			{ id: 'monitor', label: 'ground monitor stations', group: 'control', color: 'var(--copper)' },
			{ id: 'upload', label: 'upload corrections', group: 'control', color: 'var(--copper)' },
			{ id: 'travel', label: 'signal crosses space', group: 'link', color: 'var(--chart-6)' },
			{ id: 'receiver', label: 'receiver correlates the code', group: 'user', color: 'var(--chart-2)' },
			{ id: 'solve', label: 'solve position and clock', group: 'user', color: 'var(--chart-4)' },
		],
		edges: [
			{ from: 'sat', to: 'broadcast' },
			{ from: 'broadcast', to: 'travel' },
			{ from: 'monitor', to: 'upload', label: 'tracks' },
			{ from: 'upload', to: 'sat', label: 'corrects' },
			{ from: 'travel', to: 'receiver' },
			{ from: 'receiver', to: 'solve' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={300}
	caption="The satellite is the clock, the ground network keeps the clock honest, and the receiver turns travel time into a position. Take away the control segment and the orbits drift, in hours, by enough to ruin the fix, which is why the system is three segments and not one."
/>
