import { describe, it, expect } from 'vitest';
import { placeEdgeLabels, type Box, type LabelEdge, type Point } from './labelPlacement';

function overlaps(a: Box, b: Box): boolean {
	return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function boxOf(center: Point, w: number, h: number): Box {
	return { x: center.x - w / 2, y: center.y - h / 2, w, h };
}

describe('placeEdgeLabels', () => {
	it('splits a request and its response off the nodes and off each other', () => {
		const nodes: Box[] = [
			{ x: 0, y: 0, w: 140, h: 80 },
			{ x: 260, y: 0, w: 140, h: 80 },
		];
		const edges: LabelEdge[] = [
			{ id: 'a->b', source: { x: 140, y: 40 }, target: { x: 260, y: 40 }, width: 96, height: 22 },
			{ id: 'b->a', source: { x: 260, y: 40 }, target: { x: 140, y: 40 }, width: 96, height: 22 },
		];

		const anchors = placeEdgeLabels(nodes, edges);
		const boxes = edges.map((edge) => boxOf(anchors[edge.id]!, edge.width, edge.height));

		for (const box of boxes) for (const node of nodes) expect(overlaps(box, node)).toBe(false);
		expect(overlaps(boxes[0]!, boxes[1]!)).toBe(false);
	});

	it('lifts a label clear when it is wider than the gap it sits in', () => {
		const nodes: Box[] = [
			{ x: 0, y: 0, w: 140, h: 400 },
			{ x: 180, y: 0, w: 140, h: 400 },
		];
		const edges: LabelEdge[] = [
			{ id: 'x', source: { x: 140, y: 200 }, target: { x: 180, y: 200 }, width: 200, height: 22 },
		];

		const anchors = placeEdgeLabels(nodes, edges);
		const box = boxOf(anchors.x!, 200, 22);

		for (const node of nodes) expect(overlaps(box, node)).toBe(false);
	});
});
