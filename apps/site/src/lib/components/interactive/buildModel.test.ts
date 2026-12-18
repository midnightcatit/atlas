import { describe, expect, it } from 'vitest';
import {
	addLink,
	addPiece,
	emptyState,
	movePiece,
	removeLink,
	removePiece,
	setLinkLabel,
	type BuildState,
	type PaletteKind,
} from './buildModel';

function place(
	state: BuildState,
	kind: PaletteKind,
	col: number,
	row: number,
	id: string,
): BuildState {
	return addPiece(state, { id, kind, label: id, col, row });
}

describe('build model', () => {
	it('refuses to place two pieces in one cell', () => {
		let state = emptyState();
		state = place(state, 'client', 0, 0, 'a');
		state = place(state, 'service', 0, 0, 'b');
		expect(state.pieces.map((p) => p.id)).toEqual(['a']);
	});

	it('drops the links that touched a removed piece', () => {
		let state = emptyState();
		state = place(state, 'client', 0, 0, 'a');
		state = place(state, 'service', 1, 0, 'b');
		state = addLink(state, 'a', 'b', 'l1');
		state = removePiece(state, 'b');
		expect(state.pieces).toHaveLength(1);
		expect(state.links).toHaveLength(0);
	});

	it('refuses a self-link and a duplicate connection', () => {
		let state = emptyState();
		state = place(state, 'client', 0, 0, 'a');
		state = place(state, 'service', 1, 0, 'b');
		expect(addLink(state, 'a', 'a', 'l1').links).toHaveLength(0);
		state = addLink(state, 'a', 'b', 'l1');
		state = addLink(state, 'a', 'b', 'l2');
		expect(state.links.map((l) => l.id)).toEqual(['l1']);
	});

	it('moves a piece only into a free cell', () => {
		let state = emptyState();
		state = place(state, 'client', 0, 0, 'a');
		state = place(state, 'service', 1, 0, 'b');
		expect(movePiece(state, 'a', 1, 0).pieces.find((p) => p.id === 'a')).toMatchObject({
			col: 0,
			row: 0,
		});
		expect(movePiece(state, 'a', 2, 1).pieces.find((p) => p.id === 'a')).toMatchObject({
			col: 2,
			row: 1,
		});
	});

	it('labels a link and removes it again', () => {
		let state = emptyState();
		state = place(state, 'client', 0, 0, 'a');
		state = place(state, 'service', 1, 0, 'b');
		state = addLink(state, 'a', 'b', 'l1');
		state = setLinkLabel(state, 'l1', 'GET /');
		expect(state.links[0]!.label).toBe('GET /');
		expect(removeLink(state, 'l1').links).toHaveLength(0);
	});
});
