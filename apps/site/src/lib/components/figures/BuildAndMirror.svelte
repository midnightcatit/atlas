<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The build and publication flow. A monorepo holds one tree and one history; a
	 * declared build graph (Blaze, public as Bazel) builds only what changed; the
	 * commit stream is one timeline for the whole tree; Copybara exports a filtered
	 * one-way copy to a public repository, which trails the source of truth.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'source', label: 'one tree, one history' },
			{ id: 'publish', label: 'published outward' },
		],
		nodes: [
			{
				id: 'mono',
				label: 'monorepo: the whole codebase, one version',
				group: 'source',
				color: 'var(--chart-2)',
			},
			{
				id: 'build',
				label: 'declared build graph (Blaze / Bazel): build what changed',
				group: 'source',
				color: 'var(--chart-3)',
			},
			{
				id: 'history',
				label: 'one commit stream (Piper): the record of the tree',
				group: 'source',
				color: 'var(--chart-8)',
			},
			{
				id: 'copybara',
				label: 'Copybara: filtered, one-way export',
				group: 'publish',
				color: 'var(--chart-5)',
			},
			{
				id: 'public',
				label: 'public repository: a faithful but delayed view',
				group: 'publish',
				color: 'var(--chart-6)',
			},
		],
		edges: [
			{ from: 'mono', to: 'build' },
			{ from: 'mono', to: 'history' },
			{ from: 'history', to: 'copybara' },
			{ from: 'copybara', to: 'public' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={500}
	caption="The floor under a large codebase: one repository with one history, a build system that reads a declared graph of targets and rebuilds only what changed, and one commit stream for the whole tree. Publication is a one-way mirror, not a copy: a tool such as Copybara exports a filtered subset to a public repository, so the public tree trails the internal source of truth by design. A closed pull request is not a verdict on the work."
/>
