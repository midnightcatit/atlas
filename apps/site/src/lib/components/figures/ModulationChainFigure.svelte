<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * One bit from a program to a wave and back, as a flow. The bits are mapped to
	 * symbols, the symbols shape into pulses, and the pulses ride a carrier the
	 * oscillator makes. The medium adds noise and fading, then the receiver runs the
	 * chain backwards. Each block is a place where a bit can be lost.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'src', label: 'Source' },
			{ id: 'tx', label: 'Transmit' },
			{ id: 'air', label: 'The medium' },
			{ id: 'rx', label: 'Receive' },
		],
		nodes: [
			{ id: 'bits', label: 'bits', group: 'src', color: 'var(--chart-2)' },
			{ id: 'map', label: 'map bits to symbols', group: 'tx', color: 'var(--signal)' },
			{ id: 'pulse', label: 'shape into pulses', group: 'tx', color: 'var(--signal)' },
			{ id: 'osc', label: 'carrier oscillator', group: 'tx', color: 'var(--clock)' },
			{ id: 'mix', label: 'mix onto the carrier', group: 'tx', color: 'var(--copper)' },
			{ id: 'txant', label: 'antenna radiates', group: 'tx', color: 'var(--copper)' },
			{ id: 'air', label: 'free space, noise, fading', group: 'air', color: 'var(--chart-6)' },
			{ id: 'rxant', label: 'antenna captures', group: 'rx', color: 'var(--copper)' },
			{ id: 'lna', label: 'amplify', group: 'rx', color: 'var(--signal)' },
			{ id: 'demod', label: 'demodulate, sample', group: 'rx', color: 'var(--clock)' },
			{ id: 'out', label: 'bits', group: 'rx', color: 'var(--chart-2)' },
		],
		edges: [
			{ from: 'bits', to: 'map' },
			{ from: 'map', to: 'pulse' },
			{ from: 'osc', to: 'mix' },
			{ from: 'pulse', to: 'mix' },
			{ from: 'mix', to: 'txant' },
			{ from: 'txant', to: 'air', label: 'the wave' },
			{ from: 'air', to: 'rxant' },
			{ from: 'rxant', to: 'lna' },
			{ from: 'lna', to: 'demod' },
			{ from: 'demod', to: 'out' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={320}
	caption="A bit becomes a symbol, the symbol becomes a shape on a carrier, and the antenna turns the current into a wave. The medium does not care what the bits meant. It adds noise and fading, and the receiver has to decide which symbol came back."
/>
