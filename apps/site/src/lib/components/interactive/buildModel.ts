/**
 * The model behind the build-your-own canvas. A reader places component types on
 * a small grid and wires them together, and this module holds that arrangement as
 * plain data: a list of pieces and a list of directed links. Every change is a
 * pure function from one arrangement to the next, so the canvas only draws the
 * result and an exercise check is a plain function over the same shape.
 *
 * The eight component types are the six roles the design map already draws, plus
 * a load balancer and a CDN, which reuse the service and the external shape.
 */
import type { ShapeKey } from '$lib/components/diagram/silhouette';

/** The component types a reader can place, from the front door to the edge. */
export type PaletteKind =
	| 'client'
	| 'service'
	| 'store'
	| 'cache'
	| 'queue'
	| 'balancer'
	| 'cdn'
	| 'external';

/** One placed piece: a component type, a reader-given name, and a grid cell. */
export interface BuildPiece {
	id: string;
	kind: PaletteKind;
	/** The name the reader gives the piece, e.g. "gateway". */
	label: string;
	col: number;
	row: number;
}

/** One connection between two pieces, carrying the interface it stands for. */
export interface BuildLink {
	id: string;
	from: string;
	to: string;
	/** The interface the connection carries, e.g. "GET /limits". */
	label: string;
}

/** The whole arrangement: what is on the canvas and how it is wired. */
export interface BuildState {
	pieces: BuildPiece[];
	links: BuildLink[];
}

/** The outcome of an exercise check: a pass or fail and a plain message. */
export interface CheckResult {
	pass: boolean;
	message: string;
}

/** A check over an arrangement. Pure, so it can be tested on its own. */
export type Predicate = (state: BuildState) => CheckResult;

/** One exercise: the goal to read, the palette to draw from, and the check. */
export interface BuildExercise {
	id: string;
	title: string;
	/** What to build, in one or two sentences. */
	goal: string;
	/** The component types this exercise offers in the palette. */
	palette: PaletteKind[];
	check: Predicate;
}

/**
 * The part of an exercise the canvas itself reads: the goal, the palette, and the
 * check. The id and title belong to the page that shows the exercise, so a page
 * that has no need of them hands the canvas just this.
 */
export type CanvasExercise = Pick<BuildExercise, 'goal' | 'palette' | 'check'>;

/** The canvas is a small grid. Four columns read as one left-to-right flow. */
export const GRID_COLS = 4;
export const GRID_ROWS = 3;

/** Every kind, in the order the palette lists them. */
export const PALETTE_KINDS: PaletteKind[] = [
	'client',
	'service',
	'store',
	'cache',
	'queue',
	'balancer',
	'cdn',
	'external',
];

/** The name a kind shows in the palette and on a piece. */
export const KIND_LABEL: Record<PaletteKind, string> = {
	client: 'client',
	service: 'service',
	store: 'store',
	cache: 'cache',
	queue: 'queue',
	balancer: 'load balancer',
	cdn: 'CDN',
	external: 'external',
};

/** The role shape each kind is drawn as, reusing the design map's silhouettes. */
export const KIND_SHAPE: Record<PaletteKind, ShapeKey> = {
	client: 'client',
	service: 'service',
	store: 'store',
	cache: 'cache',
	queue: 'queue',
	balancer: 'service',
	cdn: 'external',
	external: 'external',
};

/** The colour token each kind draws with, matching the map's role colours. */
export const KIND_COLOR: Record<PaletteKind, string> = {
	client: 'var(--chart-8)',
	service: 'var(--chart-1)',
	store: 'var(--chart-3)',
	cache: 'var(--chart-2)',
	queue: 'var(--chart-6)',
	balancer: 'var(--chart-4)',
	cdn: 'var(--chart-7)',
	external: 'var(--steel)',
};

/** An empty canvas. */
export function emptyState(): BuildState {
	return { pieces: [], links: [] };
}

/** The piece sitting in a cell, if any. */
export function pieceAt(state: BuildState, col: number, row: number): BuildPiece | undefined {
	return state.pieces.find((p) => p.col === col && p.row === row);
}

/** The piece with this id, if any. */
export function pieceById(state: BuildState, id: string): BuildPiece | undefined {
	return state.pieces.find((p) => p.id === id);
}

/** The first free cell in reading order, or null when the canvas is full. */
export function firstEmptyCell(state: BuildState): { col: number; row: number } | null {
	for (let row = 0; row < GRID_ROWS; row++) {
		for (let col = 0; col < GRID_COLS; col++) {
			if (!pieceAt(state, col, row)) return { col, row };
		}
	}
	return null;
}

/** A fresh id with the given prefix that no existing record already uses. */
export function nextId(prefix: string, existing: { id: string }[]): string {
	const taken = new Set(existing.map((e) => e.id));
	let n = existing.length + 1;
	while (taken.has(`${prefix}${n}`)) n += 1;
	return `${prefix}${n}`;
}

/** Place a piece. A cell that is already taken is left unchanged. */
export function addPiece(state: BuildState, piece: BuildPiece): BuildState {
	if (pieceAt(state, piece.col, piece.row)) return state;
	return { ...state, pieces: [...state.pieces, piece] };
}

/** Move a piece to a free cell. A taken cell, or an unknown piece, is left alone. */
export function movePiece(state: BuildState, id: string, col: number, row: number): BuildState {
	const piece = pieceById(state, id);
	if (!piece) return state;
	const occupant = pieceAt(state, col, row);
	if (occupant && occupant.id !== id) return state;
	if (piece.col === col && piece.row === row) return state;
	return {
		...state,
		pieces: state.pieces.map((p) => (p.id === id ? { ...p, col, row } : p)),
	};
}

/** Remove a piece and every link that touched it. */
export function removePiece(state: BuildState, id: string): BuildState {
	return {
		pieces: state.pieces.filter((p) => p.id !== id),
		links: state.links.filter((l) => l.from !== id && l.to !== id),
	};
}

/** Rename a piece. */
export function setPieceLabel(state: BuildState, id: string, label: string): BuildState {
	return { ...state, pieces: state.pieces.map((p) => (p.id === id ? { ...p, label } : p)) };
}

/**
 * Draw a connection. A self-link, a connection that already exists, or one that
 * names a piece that is not on the canvas, is refused.
 */
export function addLink(state: BuildState, from: string, to: string, id: string): BuildState {
	if (from === to) return state;
	if (!pieceById(state, from) || !pieceById(state, to)) return state;
	if (state.links.some((l) => l.from === from && l.to === to)) return state;
	return { ...state, links: [...state.links, { id, from, to, label: '' }] };
}

/** Remove a connection. */
export function removeLink(state: BuildState, id: string): BuildState {
	return { ...state, links: state.links.filter((l) => l.id !== id) };
}

/** Set the interface a connection carries. */
export function setLinkLabel(state: BuildState, id: string, label: string): BuildState {
	return { ...state, links: state.links.map((l) => (l.id === id ? { ...l, label } : l)) };
}
