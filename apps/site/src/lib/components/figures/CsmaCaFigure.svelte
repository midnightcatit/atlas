<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The distributed coordination function, as a flow. A station with a frame waits
	 * for the channel to be idle for the DCF interframe space, then picks a random
	 * backoff and counts down while the channel stays idle. If it hears a
	 * transmission it freezes the countdown and resumes when the channel clears. Only
	 * one station can finish its countdown at zero, which is how the collision is
	 * avoided rather than detected.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'idle', label: 'Listen' },
			{ id: 'contend', label: 'Contend' },
			{ id: 'send', label: 'Send' },
			{ id: 'retry', label: 'Recover' },
		],
		nodes: [
			{ id: 'difs', label: 'channel idle for DIFS', group: 'idle', color: 'var(--signal)' },
			{ id: 'backoff', label: 'pick backoff in [0, CW)', group: 'contend', color: 'var(--clock)' },
			{ id: 'countdown', label: 'count down idle slots', group: 'contend', color: 'var(--clock)' },
			{ id: 'busy', label: 'busy? freeze the count', group: 'contend', color: 'var(--chart-6)' },
			{ id: 'frame', label: 'transmit the frame', group: 'send', color: 'var(--copper)' },
			{ id: 'ack', label: 'wait SIFS for the ACK', group: 'send', color: 'var(--signal)' },
			{ id: 'done', label: 'acknowledged, CW resets', group: 'send', color: 'var(--chart-2)' },
			{ id: 'fail', label: 'no ACK, double CW, retry', group: 'retry', color: 'var(--chart-7)' },
		],
		edges: [
			{ from: 'difs', to: 'backoff', label: 'clear' },
			{ from: 'backoff', to: 'countdown' },
			{ from: 'countdown', to: 'busy', label: 'each slot' },
			{ from: 'busy', to: 'countdown', label: 'still idle' },
			{ from: 'countdown', to: 'frame', label: 'reaches zero' },
			{ from: 'frame', to: 'ack' },
			{ from: 'ack', to: 'done', label: 'received' },
			{ from: 'ack', to: 'fail', label: 'timeout' },
			{ from: 'fail', to: 'countdown', label: 'new backoff' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={340}
	caption="The countdown only runs while the channel is idle, so a burst of traffic pushes everyone's count later but does not make them transmit at once. That is why two stations rarely start together, and why the rare overlap costs a whole frame and a doubled window to recover from."
/>
