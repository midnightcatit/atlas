<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The cellular path from a phone to the internet. The phone talks over the air to
	 * a base station, the base station reaches the core over a wired transport, and
	 * the core splits the control plane that decides things from the user plane that
	 * carries the data. Every hop is a place latency is added and a place a handover
	 * has to keep the session alive across.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'ue', label: 'Device' },
			{ id: 'ran', label: 'Radio access' },
			{ id: 'core', label: 'Core' },
			{ id: 'net', label: 'Outside' },
		],
		nodes: [
			{ id: 'ue', label: 'phone (UE) and modem', group: 'ue', color: 'var(--chart-2)' },
			{ id: 'air', label: 'the air interface', group: 'ran', color: 'var(--chart-6)' },
			{ id: 'gnb', label: 'base station (eNodeB / gNodeB)', group: 'ran', color: 'var(--signal)' },
			{ id: 'transport', label: 'backhaul transport', group: 'ran', color: 'var(--copper)' },
			{ id: 'control', label: 'control plane (MME / AMF)', group: 'core', color: 'var(--clock)' },
			{ id: 'user', label: 'user plane (SGW / UPF)', group: 'core', color: 'var(--signal)' },
			{ id: 'internet', label: 'packet data network', group: 'net', color: 'var(--chart-4)' },
		],
		edges: [
			{ from: 'ue', to: 'air' },
			{ from: 'air', to: 'gnb' },
			{ from: 'gnb', to: 'transport' },
			{ from: 'transport', to: 'user', label: 'data' },
			{ from: 'gnb', to: 'control', label: 'signalling' },
			{ from: 'user', to: 'internet' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={460}
	caption="The data path goes through the base station and the user plane; the decisions, including the handover decision, go through the control plane. A handover moves the session from one base station to the next while both planes stay intact, which is why it takes signalling and a brief interruption."
/>
