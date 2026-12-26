<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';
	import type { HashState, ListState, StructureSpec } from './verdict';

	/**
	 * The graph renderer: a pointer structure drawn on the shared Svelte Flow
	 * engine, so it looks and behaves like every other diagram on the site. A
	 * linked list is head, nodes, and a null terminator, with the tail pointer
	 * drawn when the spec keeps one. A hash table is a column of buckets, each with
	 * its chain of keys. The `focus` lights the node the current step is touching.
	 */
	let {
		spec,
		data,
		focus = [],
		height = 300,
	}: {
		spec: StructureSpec;
		data: ListState | HashState;
		focus?: (number | string)[];
		height?: number;
	} = $props();

	const focusIds = $derived(focus.filter((f): f is string => typeof f === 'string'));

	const graph = $derived.by<FlowGraph>(() => {
		if (data.kind === 'linked-list') {
			const keepsTail = spec.kind === 'linked-list' && spec.tail;
			const nodes: FlowGraph['nodes'] = [{ id: 'head', label: 'head', group: 'list' }];
			for (const n of data.nodes) nodes.push({ id: n.id, label: n.value, group: 'list' });
			nodes.push({ id: 'null', label: '∅', group: 'list' });
			if (keepsTail) nodes.push({ id: 'tail', label: 'tail', group: 'list' });

			const edges: FlowGraph['edges'] = [
				{ from: 'head', to: data.nodes[0]?.id ?? 'null', label: 'head' },
			];
			for (let i = 0; i < data.nodes.length - 1; i++) {
				edges.push({ from: data.nodes[i]!.id, to: data.nodes[i + 1]!.id, label: 'next' });
			}
			if (data.nodes.length) {
				edges.push({ from: data.nodes.at(-1)!.id, to: 'null', label: 'next' });
			}
			if (keepsTail && data.nodes.length) {
				edges.push({ from: 'tail', to: data.nodes.at(-1)!.id, label: 'tail' });
			}
			return { groups: [{ id: 'list', label: 'nodes' }], nodes, edges };
		}

		const nodes: FlowGraph['nodes'] = [];
		const edges: FlowGraph['edges'] = [];
		data.buckets.forEach((chain, b) => {
			nodes.push({ id: `b${b}`, label: `bucket ${b}`, group: 'buckets' });
			chain.forEach((key, k) => {
				nodes.push({ id: `k${b}-${k}`, label: key, group: 'keys' });
				edges.push({ from: k === 0 ? `b${b}` : `k${b}-${k - 1}`, to: `k${b}-${k}` });
			});
		});
		return {
			groups: [
				{ id: 'buckets', label: 'buckets' },
				{ id: 'keys', label: 'chains' },
			],
			nodes,
			edges,
		};
	});
</script>

<FlowDiagram {graph} highlight={focusIds} {height} />
