import { describe, expect, it } from 'vitest';
import { allModules, designs } from './index';

const moduleIds = new Set(allModules.map((m) => m.id));

describe('designs', () => {
	it('has unique slugs and ids', () => {
		const slugs = designs.map((d) => d.slug);
		const ids = designs.map((d) => d.id);
		expect(new Set(slugs).size).toBe(slugs.length);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('gives every design a title, lede, and at least two module links', () => {
		for (const d of designs) {
			expect(d.title.length).toBeGreaterThan(0);
			expect(d.lede.length).toBeGreaterThan(0);
			expect(d.modules.length).toBeGreaterThanOrEqual(2);
		}
	});

	it('links only to modules that exist', () => {
		for (const d of designs) {
			for (const id of d.modules) expect(moduleIds.has(id)).toBe(true);
		}
	});

	it('gives every design graph unique node ids and no repeated edge', () => {
		for (const d of designs) {
			for (const [label, graph] of [
				['graph', d.graph],
				['finalGraph', d.finalGraph],
			] as const) {
				if (!graph) continue;
				const where = `${d.slug} ${label}`;
				const nodeIds = graph.nodes.map((node) => node.id);
				expect(new Set(nodeIds).size, `${where} repeats a node id`).toBe(nodeIds.length);
				// Two edges may share a pair when they carry different traffic, such as
				// prepare and commit in two-phase commit, or a manifest and a segment
				// request. A repeated from, to, kind and label is a double entry.
				const edgeKeys = graph.edges.map(
					(edge) => `${edge.from}->${edge.to}:${edge.kind}:${edge.label}`,
				);
				expect(new Set(edgeKeys).size, `${where} repeats an edge`).toBe(edgeKeys.length);
			}
		}
	});
});
