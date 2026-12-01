<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The socket API, as a flow diagram: the server half on the left and the client
	 * half on the right. The server binds, listens, and accepts a new socket per
	 * client; the client connects. After that both sides are the same send and recv.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'server', label: 'server' },
			{ id: 'conn', label: 'established' },
			{ id: 'client', label: 'client' },
		],
		nodes: [
			{ id: 'ssock', label: 'socket()', group: 'server', color: 'var(--chart-3)' },
			{ id: 'bind', label: 'bind(addr, port)', group: 'server', color: 'var(--chart-3)' },
			{ id: 'listen', label: 'listen()', group: 'server', color: 'var(--chart-3)' },
			{ id: 'accept', label: 'accept() -> new socket', group: 'server', color: 'var(--copper)' },
			{ id: 'data', label: 'send() / recv()', group: 'conn', color: 'var(--chart-1)' },
			{ id: 'csock', label: 'socket()', group: 'client', color: 'var(--chart-2)' },
			{ id: 'connect', label: 'connect(addr, port)', group: 'client', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'ssock', to: 'bind' },
			{ from: 'bind', to: 'listen' },
			{ from: 'listen', to: 'accept' },
			{ from: 'accept', to: 'data' },
			{ from: 'csock', to: 'connect' },
			{ from: 'connect', to: 'data', label: 'handshake' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={330}
	caption="The server ends with one fresh socket per client; the client ends connected. Both then share send and recv, which cost a syscall each. A UDP program skips connect and accept and uses sendto and recvfrom."
/>
