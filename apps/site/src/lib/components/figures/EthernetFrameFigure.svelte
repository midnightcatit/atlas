<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A frame on the wire, field by field, left to right. The preamble and the start
	 * frame delimiter are physical layer, the frame proper runs from the destination
	 * address to the checksum, and the interpacket gap is idle time between frames.
	 * A port that does not know where a frame starts cannot read any of it, which is
	 * why the preamble exists.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'l1', label: 'Physical layer' },
			{ id: 'frame', label: 'Frame' },
		],
		nodes: [
			{ id: 'pre', label: 'preamble (7 B)', group: 'l1', color: 'var(--chart-6)' },
			{ id: 'sfd', label: 'start delimiter (1 B)', group: 'l1', color: 'var(--chart-6)' },
			{ id: 'dst', label: 'destination MAC (6 B)', group: 'frame', color: 'var(--signal)' },
			{ id: 'src', label: 'source MAC (6 B)', group: 'frame', color: 'var(--signal)' },
			{ id: 'type', label: 'type / length (2 B)', group: 'frame', color: 'var(--clock)' },
			{ id: 'payload', label: 'payload (46 to 1500 B)', group: 'frame', color: 'var(--copper)' },
			{ id: 'fcs', label: 'checksum (4 B)', group: 'frame', color: 'var(--chart-2)' },
		],
		edges: [
			{ from: 'pre', to: 'sfd', label: '0101 pattern' },
			{ from: 'sfd', to: 'dst', label: 'frame starts' },
			{ from: 'dst', to: 'src' },
			{ from: 'src', to: 'type' },
			{ from: 'type', to: 'payload' },
			{ from: 'payload', to: 'fcs' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={260}
	caption="The preamble is a fixed alternating pattern so the receiver can lock its clock and find the boundary. Without it a port has no way to know which bit is the first of the frame. The checksum closes the frame, and the sender then stays quiet for at least twelve bytes before the next one."
/>
