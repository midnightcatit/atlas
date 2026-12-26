import { findModule } from '@m2m/curriculum';
import { DESIGN_EXERCISES } from '$lib/components/interactive/designExercises';
import { ORDER_EXERCISES } from '$lib/components/interactive/orderExercises';
import { WIRE_EXERCISES } from '$lib/components/interactive/wireExercises';
import { SPOT_EXERCISES } from '$lib/components/interactive/spotExercises';
import { mayViewPath, type Viewer } from '$lib/gated';

/**
 * The practice hub: the five ways to practise, gathered into one quiet index for
 * the practice page. Each way names the exercise type, what it is, how many
 * exist, and a link to where the exercises live. The counts are read from the
 * exercise lists and the drill pool, so a new exercise changes its number rather
 * than a number written by hand.
 *
 * A drill is the launcher itself, so its link stays on the page. A build exercise
 * lives on its design's page, so the build way links to the design area. An
 * order, wire or spot exercise lives in a module, so each one links to its own
 * module page; the module is the link data below.
 */

export interface HubLink {
	label: string;
	href: string;
}

export interface HubSection {
	/** A stable key for the row. */
	id: string;
	/** The type's name, e.g. "Order it". */
	name: string;
	/** What the type is, in one line. */
	blurb: string;
	/** How many exercises of this type exist, from the data. */
	count: number;
	/** The word for what is counted, e.g. "exercises". */
	unit: string;
	/** Where the exercises live, one link each (or one for the whole set). */
	links: HubLink[];
}

/**
 * Where each order, wire and spot exercise is placed, by the exercise's own id.
 * The exercises do not carry their page: a figure component names the exercise
 * and a module's markdown places that figure with `:::figure[slug]`. This is the
 * link data the hub reads, one module id per exercise, taken from where each
 * figure is referenced. A design exercise needs no entry, since it lives on its
 * design's page, keyed by the design slug.
 */
const MODULE_FOR_EXERCISE: Record<string, string> = {
	'pipeline-stages': '10',
	'memory-levels': '12',
	'pjrt-layers': '70',
	'half-adder': '06',
	'full-adder': '09',
	'ring-path': '23',
	'spot-backtest': '31',
	'spot-false-sharing': '23',
	'spot-clone': '17',
	'spot-tier': '54',
};

/** A module page for an exercise, or null when it has none or the viewer may not open it. */
function moduleLink(exerciseId: string, label: string, viewer: Viewer): HubLink | null {
	const id = MODULE_FOR_EXERCISE[exerciseId];
	if (!id) return null;
	const mod = findModule(id);
	if (!mod) return null;
	const href = `/${mod.track.slug}/${mod.slug}`;
	return mayViewPath(href, viewer) ? { label, href } : null;
}

/** One link per exercise, to the module that carries it, for a viewer who may open it. */
function linksFor(
	exercises: readonly { id: string; title: string }[],
	viewer: Viewer,
): HubLink[] {
	return exercises
		.map((e) => moduleLink(e.id, e.title, viewer))
		.filter((l): l is HubLink => l != null);
}

/**
 * Build the hub. `drillCount` is the drill pool the launcher draws from, so the
 * drill's number is the same set the launcher shows.
 */
export function buildPracticeHub(viewer: Viewer, drillCount: number): HubSection[] {
	return [
		{
			id: 'drill',
			name: 'Drill',
			blurb: 'Answer a quiz or a self-check from across the site, one at a time, with a score.',
			count: drillCount,
			unit: 'items',
			links: [{ label: 'Start a drill', href: '#drill' }],
		},
		{
			id: 'build',
			name: 'Build it',
			blurb:
				'Place components and wire a read path for a system design, then compare with the design.',
			count: Object.keys(DESIGN_EXERCISES).length,
			unit: 'exercises',
			links: [{ label: 'System design', href: '/design' }],
		},
		{
			id: 'order',
			name: 'Order it',
			blurb: 'Put the stages of a process in the right order.',
			count: ORDER_EXERCISES.length,
			unit: 'exercises',
			links: linksFor(ORDER_EXERCISES, viewer),
		},
		{
			id: 'wire',
			name: 'Wire it',
			blurb: 'Connect the parts of a small circuit or buffer.',
			count: WIRE_EXERCISES.length,
			unit: 'exercises',
			links: linksFor(WIRE_EXERCISES, viewer),
		},
		{
			id: 'spot',
			name: 'Spot it',
			blurb: 'Find the one line in a snippet that carries the cost or the bug.',
			count: SPOT_EXERCISES.length,
			unit: 'exercises',
			links: linksFor(SPOT_EXERCISES, viewer),
		},
	];
}
