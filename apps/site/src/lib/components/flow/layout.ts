import type { FlowGraph } from './types';

/**
 * A dependency-free layered auto-layout. It puts each node in a layer by its
 * longest path from a root, orders nodes within a layer to reduce edge crossings
 * (by the average position of their predecessors), and spaces the layers evenly.
 * This is the "auto layout" the map and the journey diagrams offer, so a reader
 * can tidy a graph without dragging anything.
 */
export function autoLayout(
	graph: FlowGraph,
	colW = 250,
	rowH = 86,
): Record<string, { x: number; y: number }> {
	const ids = graph.nodes.map((n) => n.id);
	const preds = new Map<string, string[]>();
	const succs = new Map<string, string[]>();
	for (const id of ids) {
		preds.set(id, []);
		succs.set(id, []);
	}
	for (const e of graph.edges) {
		if (!preds.has(e.to) || !succs.has(e.from)) continue;
		succs.get(e.from)!.push(e.to);
		preds.get(e.to)!.push(e.from);
	}

	// Longest-path layering, with a guard against cycles.
	const layer = new Map<string, number>();
	const visit = (id: string, depth: number, stack: Set<string>) => {
		if (stack.has(id)) return;
		if ((layer.get(id) ?? -1) >= depth) return;
		layer.set(id, depth);
		stack.add(id);
		for (const s of succs.get(id) ?? []) visit(s, depth + 1, stack);
		stack.delete(id);
	};
	for (const id of ids) if ((preds.get(id) ?? []).length === 0) visit(id, 0, new Set());
	for (const id of ids) if (!layer.has(id)) layer.set(id, 0);

	const byLayer = new Map<number, string[]>();
	for (const id of ids) {
		const l = layer.get(id)!;
		if (!byLayer.has(l)) byLayer.set(l, []);
		byLayer.get(l)!.push(id);
	}
	const layers = [...byLayer.keys()].sort((a, b) => a - b);

	// Order within a layer by the barycenter of predecessors.
	const order = new Map<string, number>();
	const bary = (id: string) => {
		const ps = preds.get(id) ?? [];
		if (ps.length === 0) return 0;
		let sum = 0;
		for (const p of ps) sum += order.get(p) ?? 0;
		return sum / ps.length;
	};
	for (const l of layers) {
		const nodes = byLayer.get(l)!;
		nodes.sort((a, b) => bary(a) - bary(b));
		nodes.forEach((id, i) => order.set(id, i));
	}

	const maxCount = Math.max(1, ...layers.map((l) => byLayer.get(l)!.length));
	const out: Record<string, { x: number; y: number }> = {};
	for (const l of layers) {
		const nodes = byLayer.get(l)!;
		const offset = (maxCount - nodes.length) / 2;
		nodes.forEach((id, i) => {
			out[id] = { x: l * colW, y: (i + offset) * rowH };
		});
	}
	return out;
}
