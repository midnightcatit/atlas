/**
 * The engine behind the try-it-yourself checks on the design pages.
 *
 * Every exercise is the same kind of question: does this arrangement do the one
 * thing the design turns on? Rather than hand-write fifty near-identical walks
 * over the canvas, an exercise states its goal as a short list of requirements
 * over the pieces and the wiring, and this module reads them in order and returns
 * the first one that is not met. The first unmet requirement is the gap, so the
 * message names what is missing instead of saying "wrong".
 *
 * The requirements are deliberately coarse, because the canvas has only eight
 * component types. A requirement tests the decision a design turns on (a shared
 * store, a queue that decouples two services, a cache the store sits behind),
 * not the fifty details the real design adds on top. Pure, so the exercises are
 * tested on their own.
 */
import type { BuildState, CheckResult, PaletteKind, Predicate } from './buildModel';
import { findChain } from './buildChecks';

/** One thing an arrangement must do to meet a design's goal. */
export type Requirement =
	/** At least one piece of this kind is on the canvas. */
	| { t: 'has'; kind: PaletteKind; why: string }
	/** At least `atLeast` pieces of this kind are on the canvas. */
	| { t: 'count'; kind: PaletteKind; atLeast: number; why: string }
	/** A path of these kinds, in order over distinct pieces and drawn links,
	    with each link labelled with the interface it carries. */
	| { t: 'path'; kinds: PaletteKind[]; why: string }
	/** A drawn link from a piece of one kind to a piece of another. */
	| { t: 'edge'; from: PaletteKind; to: PaletteKind; why: string }
	/** No drawn link from a piece of one kind to a piece of another. */
	| { t: 'noEdge'; from: PaletteKind; to: PaletteKind; why: string };

/** The one message a missing link label always gets, whichever path it is on. */
const LABEL_GAP = 'Label each connection on the path with the interface it carries.';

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

/** Whether any piece of one kind is wired to a piece of another. */
function hasEdge(state: BuildState, from: PaletteKind, to: PaletteKind): boolean {
	const fromIds = new Set(idsOfKind(state, from));
	const toIds = new Set(idsOfKind(state, to));
	return state.links.some((l) => fromIds.has(l.from) && toIds.has(l.to));
}

/** The gap a requirement leaves, or null when the arrangement meets it. */
function unmet(state: BuildState, r: Requirement): string | null {
	switch (r.t) {
		case 'has':
			return idsOfKind(state, r.kind).length === 0 ? r.why : null;
		case 'count':
			return idsOfKind(state, r.kind).length < r.atLeast ? r.why : null;
		case 'path':
			if (findChain(state, r.kinds, true)) return null;
			// The path is there but a link on it carries no interface.
			if (findChain(state, r.kinds, false)) return LABEL_GAP;
			return r.why;
		case 'edge':
			return hasEdge(state, r.from, r.to) ? null : r.why;
		case 'noEdge':
			return hasEdge(state, r.from, r.to) ? r.why : null;
	}
}

/**
 * Turn a goal into a check: read the requirements in order, return the first gap,
 * and pass with `passMessage` when every one is met.
 */
export function makeCheck(passMessage: string, reqs: Requirement[]): Predicate {
	return (state) => {
		for (const r of reqs) {
			const why = unmet(state, r);
			if (why) return fail(why);
		}
		return pass(passMessage);
	};
}
