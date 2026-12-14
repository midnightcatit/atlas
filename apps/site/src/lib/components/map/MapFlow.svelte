<script lang="ts">
	import { onMount } from 'svelte';
	import {
		SvelteFlow,
		Controls,
		MiniMap,
		Background,
		BackgroundVariant,
		MarkerType,
		Panel,
		type Node,
		type Edge,
	} from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import { tracks } from '@m2m/curriculum';
	import { goto } from '$app/navigation';
	import FlowNode from '$lib/components/flow/FlowNode.svelte';
	import { autoLayout } from '$lib/components/flow/layout';

	/**
	 * The concept map, on the same Svelte Flow engine as the journeys. A root node
	 * fans out to the tracks, and a track expands to reveal its modules, so the map
	 * opens as a summary and drills down on demand. Click a module to open it.
	 */
	const TRACK_COLOR: Record<string, string> = {
		foundations: 'var(--chart-4)',
		systems: 'var(--chart-8)',
		'low-latency': 'var(--chart-5)',
		quant: 'var(--chart-3)',
		physical: 'var(--chart-6)',
	};

	const ROW = 62;
	const GAP = 44;

	let expanded = $state<Set<string>>(new Set());
	let autoOn = $state(false);
	let full = $state(false);
	let host = $state<HTMLDivElement | null>(null);

	onMount(() => {
		const onChange = () => (full = document.fullscreenElement === host);
		document.addEventListener('fullscreenchange', onChange);
		return () => document.removeEventListener('fullscreenchange', onChange);
	});

	function toggleFull() {
		if (document.fullscreenElement) void document.exitFullscreen();
		else void host?.requestFullscreen?.();
	}

	const graph = $derived.by(() => {
		const nodes: Node[] = [];
		const edges: Edge[] = [];
		let y = 0;

		tracks.forEach((t) => {
			const open = expanded.has(t.slug);
			const kids = open ? t.modules : [];
			const blockH = Math.max(kids.length, 1) * ROW;
			const built = t.modules.filter((m) => m.status === 'built').length;
			const color = TRACK_COLOR[t.slug] ?? 'var(--steel)';

			nodes.push({
				id: `track:${t.slug}`,
				type: 'flow',
				position: { x: 300, y: y + blockH / 2 - 22 },
				data: { label: `${t.title} · ${built}/${t.modules.length}`, color },
			});
			edges.push({
				id: `et-${t.slug}`,
				source: 'root',
				target: `track:${t.slug}`,
				type: 'smoothstep',
				markerEnd: MarkerType.ArrowClosed,
			});

			kids.forEach((m, j) => {
				const id = `module:${m.id}`;
				nodes.push({
					id,
					type: 'flow',
					position: { x: 640, y: y + j * ROW },
					data: {
						label: `${m.id} · ${m.title.split(':')[0]}`,
						color: m.status === 'built' ? color : 'var(--hairline-strong)',
						href: `/${t.slug}/${m.slug}`,
					},
				});
				edges.push({ id: `em-${m.id}`, source: `track:${t.slug}`, target: id, type: 'smoothstep' });
			});

			y += blockH + GAP;
		});

		nodes.push({
			id: 'root',
			type: 'flow',
			position: { x: 0, y: y / 2 - 22 },
			data: { label: 'metal to market', color: 'var(--ink)' },
		});

		if (autoOn) {
			const fg = {
				groups: [],
				nodes: nodes.map((n) => ({ id: n.id, label: '', group: '' })),
				edges: edges.map((e) => ({ from: e.source, to: e.target })),
			};
			const pos = autoLayout(fg);
			for (const n of nodes) {
				const p = pos[n.id];
				if (p) n.position = p;
			}
		}

		return { nodes, edges };
	});

	const nodeTypes = { flow: FlowNode };

	function onNodeClick({ node }: { node: Node }) {
		const href = (node.data as { href?: string })?.href;
		if (href) {
			void goto(href);
			return;
		}
		if (node.id.startsWith('track:')) {
			const slug = node.id.slice(6);
			expanded = new Set(
				expanded.has(slug) ? [...expanded].filter((s) => s !== slug) : [...expanded, slug],
			);
		}
	}
</script>

<div class="canvas" bind:this={host}>
	<SvelteFlow
		nodes={graph.nodes}
		edges={graph.edges}
		{nodeTypes}
		onnodeclick={onNodeClick}
		fitView
		panOnScroll
		zoomOnScroll
		zoomOnPinch
		nodesDraggable={false}
		nodesConnectable={false}
		minZoom={0.3}
		maxZoom={1.8}
	>
		<Controls />
		<MiniMap
			pannable
			zoomable
			width={128}
			height={84}
			position="bottom-right"
			nodeBorderRadius={2}
			style="margin: 10px"
			class="mm"
		/>
		<Background variant={BackgroundVariant.Dots} />
		<Panel position="top-left">
			<div class="hint">Click a track to expand or collapse it. Click a module to open it.</div>
		</Panel>
		<Panel position="top-right">
			<div class="tools">
				<button type="button" onclick={() => (expanded = new Set(tracks.map((t) => t.slug)))}>
					Expand all
				</button>
				<button type="button" onclick={() => (expanded = new Set())}>Collapse all</button>
				<button type="button" onclick={() => (autoOn = true)}>Auto layout</button>
				<button type="button" onclick={() => (autoOn = false)}>Reset</button>
				<button type="button" onclick={toggleFull}>
					{full ? 'Exit full screen' : 'Full screen'}
				</button>
			</div>
		</Panel>
	</SvelteFlow>
</div>

<style>
	.canvas {
		height: 34rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		overflow: hidden;
		background: var(--die);
		--xy-edge-stroke: var(--steel);
		--xy-edge-stroke-selected: var(--signal);
		--xy-edge-label-background-color: transparent;
		--xy-handle-background-color: var(--steel);
		--xy-handle-border-color: var(--die);
		--xy-minimap-background-color: var(--die);
		--xy-minimap-mask-background-color: color-mix(in oklab, var(--substrate) 70%, transparent);
		--xy-minimap-node-background-color: var(--hairline-strong);
		--xy-controls-button-background-color: var(--die);
		--xy-controls-button-color: var(--steel);
		--xy-controls-button-border-color: var(--hairline);
		--xy-controls-button-background-color-hover: var(--sunken);
		--xy-controls-button-color-hover: var(--signal);
		--xy-attribution-background-color: transparent;
		--xy-background-color: var(--die);
		--xy-background-pattern-color: var(--hairline);
	}
	.canvas:fullscreen {
		height: 100vh;
		border-radius: 0;
		background: var(--substrate);
	}
	.canvas :global(.svelte-flow__minimap) {
		border: 1px solid var(--hairline);
		border-radius: 8px;
		overflow: hidden;
	}
	.hint {
		background: color-mix(in oklab, var(--die) 88%, transparent);
		border: 1px solid var(--hairline);
		border-radius: 6px;
		padding: 0.3rem 0.6rem;
		font-size: 0.76rem;
		color: var(--steel);
	}
	.tools {
		display: flex;
		gap: 0.3rem;
	}
	.tools button {
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		background: var(--die);
		color: var(--steel);
		font-family: var(--font-data);
		font-size: 0.72rem;
		padding: 0.3rem 0.6rem;
		cursor: pointer;
	}
	.tools button:hover {
		color: var(--signal);
		border-color: var(--signal);
	}
</style>
