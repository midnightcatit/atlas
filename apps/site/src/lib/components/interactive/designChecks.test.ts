import { describe, expect, it } from 'vitest';
import { makeCheck, type Requirement } from './designChecks';
import {
	addLink,
	addPiece,
	emptyState,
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

function wire(state: BuildState, from: string, to: string, id: string, label = 'call'): BuildState {
	return setLinkLabel(addLink(state, from, to, id), id, label);
}

/** A client, a service, and a store, wired in a labelled line. */
function line(): BuildState {
	let s = emptyState();
	s = place(s, 'client', 0, 0, 'c');
	s = place(s, 'service', 1, 0, 's');
	s = place(s, 'store', 2, 0, 'd');
	s = wire(s, 'c', 's', 'l1');
	s = wire(s, 's', 'd', 'l2');
	return s;
}

describe('makeCheck requirements', () => {
	it('passes with the pass message when every requirement holds', () => {
		const reqs: Requirement[] = [
			{ t: 'has', kind: 'client', why: 'no client' },
			{ t: 'path', kinds: ['client', 'service', 'store'], why: 'no path' },
		];
		const r = makeCheck('built it', reqs)(line());
		expect(r).toEqual({ pass: true, message: 'built it' });
	});

	it('has reports a kind that is missing', () => {
		const reqs: Requirement[] = [{ t: 'has', kind: 'queue', why: 'add a queue' }];
		const r = makeCheck('ok', reqs)(line());
		expect(r.pass).toBe(false);
		expect(r.message).toBe('add a queue');
	});

	it('count reports too few pieces, and passes at the threshold', () => {
		const reqs: Requirement[] = [{ t: 'count', kind: 'store', atLeast: 2, why: 'add a store' }];
		expect(makeCheck('ok', reqs)(line()).message).toBe('add a store');
		const two = place(line(), 'store', 3, 0, 'd2');
		expect(makeCheck('ok', reqs)(two).pass).toBe(true);
	});

	it('path needs the wiring and each link labelled', () => {
		const reqs: Requirement[] = [
			{ t: 'path', kinds: ['client', 'service', 'store'], why: 'wire the line' },
		];
		// The pieces are there but not wired.
		const unwired = place(place(emptyState(), 'client', 0, 0, 'c'), 'service', 1, 0, 's');
		expect(makeCheck('ok', reqs)(unwired).message).toBe('wire the line');
		// Wired, but a link carries no interface.
		let blank = line();
		blank = { ...blank, links: blank.links.map((l, i) => (i === 0 ? { ...l, label: '' } : l)) };
		expect(makeCheck('ok', reqs)(blank).message).toMatch(/label each connection/i);
		// Wired and labelled.
		expect(makeCheck('ok', reqs)(line()).pass).toBe(true);
	});

	it('edge needs a drawn link between two kinds', () => {
		const reqs: Requirement[] = [
			{ t: 'edge', from: 'service', to: 'external', why: 'call the provider' },
		];
		const withExternal = place(line(), 'external', 3, 0, 'x');
		expect(makeCheck('ok', reqs)(withExternal).message).toBe('call the provider');
		expect(makeCheck('ok', reqs)(wire(withExternal, 's', 'x', 'l3')).pass).toBe(true);
	});

	it('noEdge is met until that link is drawn', () => {
		const reqs: Requirement[] = [
			{ t: 'noEdge', from: 'service', to: 'store', why: 'keep off the store' },
		];
		expect(makeCheck('ok', reqs)(line()).message).toBe('keep off the store');
		let s = emptyState();
		s = place(s, 'client', 0, 0, 'c');
		s = place(s, 'service', 1, 0, 'sv');
		s = place(s, 'store', 2, 0, 'st');
		s = wire(s, 'c', 'sv', 'l1');
		expect(makeCheck('ok', reqs)(s).pass).toBe(true);
	});

	it('reports the first unmet requirement, in order', () => {
		const reqs: Requirement[] = [
			{ t: 'has', kind: 'client', why: 'first' },
			{ t: 'has', kind: 'queue', why: 'second' },
		];
		expect(makeCheck('ok', reqs)(emptyState()).message).toBe('first');
		const clientOnly = place(emptyState(), 'client', 0, 0, 'c');
		expect(makeCheck('ok', reqs)(clientOnly).message).toBe('second');
	});
});
