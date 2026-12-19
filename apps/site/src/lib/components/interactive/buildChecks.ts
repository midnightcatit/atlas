/**
 * The exercise checks. Each one is a small pure function over a canvas
 * arrangement: it finds the pieces of each kind, walks the wiring, and returns a
 * pass or a plain message that names what is missing. Pure, so the two checks are
 * tested on their own and the canvas never has to know what "correct" means.
 */
import type { BuildLink, BuildState, CheckResult, PaletteKind } from './buildModel';

export interface Chain {
	/** The piece ids along the path, in order. */
	nodes: string[];
	/** The link between each consecutive pair. */
	links: BuildLink[];
}

function pass(message: string): CheckResult {
	return { pass: true, message };
}

function fail(message: string): CheckResult {
	return { pass: false, message };
}

/** The ids of every piece of a kind, in canvas order. */
function idsOfKind(state: BuildState, kind: PaletteKind): string[] {
	return state.pieces.filter((p) => p.kind === kind).map((p) => p.id);
}

/** The link running from one piece to another, if one is drawn. */
function linkBetween(state: BuildState, from: string, to: string): BuildLink | undefined {
	return state.links.find((l) => l.from === from && l.to === to);
}

/**
 * The first path of pieces whose kinds match `kinds` in order, over distinct
 * nodes and drawn links. With `requireLabels`, every link on the path must carry
 * a non-empty interface. Returns null when no such path exists.
 */
export function findChain(
	state: BuildState,
	kinds: PaletteKind[],
	requireLabels: boolean,
): Chain | null {
	const nodes: string[] = [];
	const links: BuildLink[] = [];

	const walk = (depth: number): Chain | null => {
		if (depth === kinds.length) return { nodes: [...nodes], links: [...links] };
		for (const candidate of state.pieces) {
			if (candidate.kind !== kinds[depth] || nodes.includes(candidate.id)) continue;
			if (depth > 0) {
				const link = linkBetween(state, nodes[depth - 1]!, candidate.id);
				if (!link) continue;
				if (requireLabels && !link.label.trim()) continue;
				links.push(link);
			}
			nodes.push(candidate.id);
			const found = walk(depth + 1);
			if (found) return found;
			nodes.pop();
			if (depth > 0) links.pop();
		}
		return null;
	};

	return walk(0);
}

/**
 * Build a limiter: one request path, a client to a gateway to a limiter to the
 * counter store. Both the gateway and the limiter are service pieces, so the
 * check reads the wiring, not the names.
 */
export function rateLimiterCheck(state: BuildState): CheckResult {
	if (idsOfKind(state, 'client').length === 0) {
		return fail('Add a client. That is the caller whose requests get limited.');
	}
	if (idsOfKind(state, 'service').length < 2) {
		return fail('Add two services: a gateway in front, and a limiter behind it.');
	}
	if (idsOfKind(state, 'store').length === 0) {
		return fail('Add a store. That is the shared counter that holds each key’s allowance.');
	}

	const kinds: PaletteKind[] = ['client', 'service', 'service', 'store'];
	const labelled = findChain(state, kinds, true);
	if (labelled) {
		return pass(
			'That is a limiter. The gateway checks before the request reaches the service, and the count lives in one shared store.',
		);
	}
	if (findChain(state, kinds, false)) {
		return fail('Label each connection on the path with the interface it carries.');
	}
	return fail(
		'Wire one request path: the client to the gateway, the gateway to the limiter, the limiter to the counter store.',
	);
}

/**
 * Build the read path with a cache in it: a client reads through a service and a
 * cache, and the cache reaches the store on a miss. The service must not connect
 * straight to the store, or the read path still touches it.
 */
export function cacheCheck(state: BuildState): CheckResult {
	if (idsOfKind(state, 'client').length === 0) {
		return fail('Add a client. That is the read path the cache is meant to speed up.');
	}
	if (idsOfKind(state, 'service').length === 0) {
		return fail('Add a service. That is the read path the cache sits in front of.');
	}
	if (idsOfKind(state, 'cache').length === 0) {
		return fail('Add a cache, between the service and the store.');
	}
	if (idsOfKind(state, 'store').length === 0) {
		return fail('Add a store. That is the source of truth the cache fronts.');
	}

	const kinds: PaletteKind[] = ['client', 'service', 'cache', 'store'];
	const labelled = findChain(state, kinds, true);
	const chain = labelled ?? findChain(state, kinds, false);
	if (!chain) {
		return fail(
			'Wire it in one line: the client to the service, the service to the cache, the cache to the store.',
		);
	}

	// The service on the read path must reach the store only through the cache.
	const serviceId = chain.nodes[1]!;
	const storeIds = new Set(idsOfKind(state, 'store'));
	const direct = state.links.some((l) => l.from === serviceId && storeIds.has(l.to));
	if (direct) {
		return fail(
			'The service still connects straight to the store. Take that line out, so a read reaches the store only through the cache.',
		);
	}
	if (!labelled) {
		return fail('Label each connection on the path with the interface it carries.');
	}
	return pass(
		'That is the shape. The service reads through the cache, the cache reaches the store on a miss, and the store is off the read path.',
	);
}
