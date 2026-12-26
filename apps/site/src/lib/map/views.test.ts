import { describe, expect, it } from 'vitest';
import { courseOverview, findView, trackView } from './views';
import type { GraphView } from '$lib/components/diagram/types';
import type { Viewer } from '$lib/gated';

const publicViewer: Viewer = { allowed: false, admin: false };
const adminViewer: Viewer = { allowed: true, admin: true };

/** Every edge points at two nodes the view actually draws. */
function edgesResolve(view: GraphView): boolean {
	const ids = new Set(view.nodes.map((n) => n.id));
	return view.edges.every((e) => ids.has(e.from) && ids.has(e.to));
}

/** The view is one connected piece when its edges are read without direction. */
function connected(view: GraphView): boolean {
	if (view.nodes.length === 0) return true;
	const parent = new Map(view.nodes.map((n) => [n.id, n.id]));
	const find = (id: string): string => {
		let root = id;
		while (parent.get(root) !== root) root = parent.get(root) as string;
		return root;
	};
	for (const e of view.edges) {
		parent.set(find(e.from), find(e.to));
	}
	const roots = new Set(view.nodes.map((n) => find(n.id)));
	return roots.size === 1;
}

describe('concept-map views', () => {
	it('draws only edges that resolve to nodes, on every track', () => {
		const slugs = [
			'on-ramp',
			'foundations',
			'systems',
			'low-latency',
			'quant',
			'physical',
			'software',
			'cloud',
			'mental-model',
		];
		for (const slug of slugs) {
			const view = trackView(slug, publicViewer);
			expect(view, `track ${slug} has a view`).not.toBeNull();
			expect(edgesResolve(view!), `track ${slug} has no dangling edge`).toBe(true);
			expect(connected(view!), `track ${slug} reads as one piece`).toBe(true);
		}
	});

	it('wires the software track from prerequisites, so module 38 branches', () => {
		const view = trackView('software', publicViewer);
		expect(view).not.toBeNull();
		const has = (from: string, to: string) =>
			view!.edges.some((e) => e.from === `module:${from}` && e.to === `module:${to}`);
		// 38 is a floor: it names only module 12, which is in another track, so
		// nothing inside the software track points at it.
		expect(view!.edges.some((e) => e.to === 'module:38')).toBe(false);
		// The declared prerequisites, drawn as edges: 43 and 47 both build on 38,
		// and 44 builds on both 38 and 43, which a flat list would not show.
		expect(has('38', '43')).toBe(true);
		expect(has('38', '47')).toBe(true);
		expect(has('38', '44')).toBe(true);
		expect(has('43', '44')).toBe(true);
	});

	it('labels each arrow with its relationship, not a bare line', () => {
		const view = trackView('software', publicViewer)!;
		for (const e of view.edges) {
			expect(e.label, `${e.from}->${e.to} carries a label`).toBeTruthy();
		}
	});

	it('draws the course from cross-track prerequisites, and hides the private track', () => {
		const course = courseOverview(publicViewer);
		expect(edgesResolve(course)).toBe(true);
		expect(course.nodes.some((n) => n.id === 'track:runtime')).toBe(false);
		// Foundations feeds software (module 38 needs module 12), so the arrow runs
		// foundations to software, the direction of the dependency.
		expect(
			course.edges.some((e) => e.from === 'track:foundations' && e.to === 'track:software'),
		).toBe(true);

		const admin = courseOverview(adminViewer);
		expect(admin.nodes.some((n) => n.id === 'track:runtime')).toBe(true);
		expect(admin.edges.some((e) => e.to === 'track:runtime')).toBe(true);
	});

	it('resolves a track map by id, and refuses an unknown one', () => {
		expect(findView('track-software', publicViewer)?.id).toBe('track-software');
		expect(findView('course', publicViewer)?.id).toBe('course');
		expect(findView('track-runtime', publicViewer)).toBeNull();
		expect(findView('nonsense', publicViewer)).toBeNull();
	});
});
