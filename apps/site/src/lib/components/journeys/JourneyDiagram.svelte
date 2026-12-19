<script lang="ts">
	import { allModules, moduleHref, type Journey } from '@m2m/curriculum';
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import TraceMap from '$lib/components/interactive/TraceMap.svelte';
	import TraceMini from '$lib/components/interactive/TraceMini.svelte';
	import { traceStops } from '$lib/components/diagram/trace';
	import type { CameraStop, MoveRequest } from '$lib/components/diagram/cameraPath';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The journey as a Svelte Flow diagram: services as nodes, calls as labelled
	 * edges, and each tier as a boundary, so you can see what is inside the system
	 * and what is not. Built on the shared flow engine.
	 *
	 * The play control walks the click down through the layers, in the same flow
	 * order the diagram draws. Stepping it moves the camera along the line the
	 * flow arrives on, so following the click is a camera that follows the wire.
	 * Clicking a box moves the view to it; the stations list under the figure
	 * opens each box's module, so following the click and opening a layer stay
	 * separate moves.
	 */
	let { journey }: { journey: Journey } = $props();

	const KIND_VAR: Record<string, string> = {
		net: 'var(--chart-2)',
		edge: 'var(--chart-1)',
		compute: 'var(--chart-3)',
		cache: 'var(--chart-4)',
		db: 'var(--chart-5)',
		queue: 'var(--chart-6)',
		store: 'var(--chart-7)',
		render: 'var(--chart-8)',
		gpu: 'var(--copper)',
	};

	const graph = $derived<FlowGraph>({
		groups: journey.graph.groups,
		nodes: journey.graph.nodes.map((n) => {
			const mod = n.module ? allModules.find((m) => m.id === n.module) : undefined;
			return {
				id: n.id,
				label: n.label,
				group: n.group,
				color: KIND_VAR[n.kind] ?? 'var(--steel)',
				href: mod ? moduleHref(mod) : undefined,
			};
		}),
		edges: journey.graph.edges,
	});

	// The walk in flow order, and the camera stops it drives. The first box has
	// no incoming line, so only later boxes ride an edge.
	const stops = $derived(traceStops(journey.graph));
	const cameraStops = $derived<CameraStop[]>(
		stops.map((stop) => ({ nodeId: stop.nodeId, edgeId: stop.edgeIds[0] ?? null })),
	);
	const steps = $derived(
		stops.map((stop) => ({ id: stop.nodeId, title: stop.title, detail: stop.detail })),
	);

	let index = $state(0);
	// A one-shot camera move; the nonce makes a repeated request still register.
	let request = $state<MoveRequest | null>(null);
	// The below-canvas trace control and its playing state. The fullscreen row
	// drives the same control, so the walk and the timer stay one. `mapFullscreen`
	// is the map's fullscreen state, used to retire the below-canvas control while
	// the map owns the screen.
	type TraceControl = {
		toggle: () => void;
		stepBy: (delta: number) => void;
		goTo: (i: number) => void;
	};
	let traceControl = $state<TraceControl | null>(null);
	let tracePlaying = $state(false);
	let mapFullscreen = $state(false);
	function onStep(next: number) {
		request = { index: next, nonce: (request?.nonce ?? 0) + 1 };
	}
</script>

{#snippet trace()}
	<TraceMini
		{index}
		last={steps.length - 1}
		playing={tracePlaying}
		label="Follow the click"
		current={steps[index]}
		ontoggle={() => traceControl?.toggle()}
		onstep={(delta) => traceControl?.stepBy(delta)}
		ongoTo={(i) => traceControl?.goTo(i)}
	/>
{/snippet}

<FlowDiagram
	{graph}
	height={440}
	stops={cameraStops}
	{request}
	bind:fullscreen={mapFullscreen}
	trace={steps.length > 1 ? trace : undefined}
	caption="Boxes are services, arrows are calls, and the groups are boundaries: what is yours, what is the edge, and what is rented. Drag to pan and scroll to zoom, click a box to move the view to it, and step the trace below to follow the click down the layers. The stations list opens each layer's module."
/>

{#if steps.length > 1}
	<div class="trace" inert={mapFullscreen ? true : undefined}>
		<TraceMap
			bind:this={traceControl}
			{steps}
			bind:index
			bind:playing={tracePlaying}
			onstep={onStep}
			label="Follow the click"
		/>
	</div>
{/if}

<style>
	.trace {
		margin-top: 0.9rem;
		padding: 0.9rem 1rem 1rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
	}
</style>
