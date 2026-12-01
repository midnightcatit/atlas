<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A continuous integration pipeline. Each stage runs only if the one before it
	 * passed, so a broken change stops at the first stage that catches it and never
	 * reaches the artifact. The lockfile is installed first, so the whole run is a
	 * function of the committed source.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'src', label: 'Check out' },
			{ id: 'build', label: 'Build' },
			{ id: 'verify', label: 'Verify' },
			{ id: 'ship', label: 'Package' },
		],
		nodes: [
			{ id: 'checkout', label: 'checkout + install from lockfile', group: 'src', color: 'var(--steel)' },
			{ id: 'compile', label: 'compile', group: 'build', color: 'var(--signal)' },
			{ id: 'typecheck', label: 'typecheck', group: 'verify', color: 'var(--copper)' },
			{ id: 'test', label: 'run tests', group: 'verify', color: 'var(--copper)' },
			{ id: 'artifact', label: 'build artifact', group: 'ship', color: 'var(--chart-6)' },
			{ id: 'publish', label: 'publish / deploy', group: 'ship', color: 'var(--chart-6)' },
		],
		edges: [
			{ from: 'checkout', to: 'compile' },
			{ from: 'compile', to: 'typecheck' },
			{ from: 'typecheck', to: 'test' },
			{ from: 'test', to: 'artifact', label: 'pass' },
			{ from: 'artifact', to: 'publish' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={320}
	caption="The pipeline fails fast: a broken change stops at the first stage that catches it, so nothing bad reaches the artifact. Every stage runs from the committed lockfile, so the same commit produces the same result on every machine. A green pipeline is the gate a change has to pass before it reaches the main branch."
/>
