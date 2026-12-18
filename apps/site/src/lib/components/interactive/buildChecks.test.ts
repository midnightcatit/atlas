import { describe, expect, it } from 'vitest';
import { cacheCheck, rateLimiterCheck } from './buildChecks';
import {
	addLink,
	addPiece,
	emptyState,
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

/** A wired limiter: client to gateway to limiter to counter store. */
function limiter(): BuildState {
	let s = emptyState();
	s = place(s, 'client', 0, 0, 'c');
	s = place(s, 'service', 1, 0, 'gateway');
	s = place(s, 'service', 2, 0, 'limiter');
	s = place(s, 'store', 3, 0, 'counter');
	s = addLink(s, 'c', 'gateway', 'l1');
	s = addLink(s, 'gateway', 'limiter', 'l2');
	s = addLink(s, 'limiter', 'counter', 'l3');
	s = { ...s, links: s.links.map((l) => ({ ...l, label: 'call' })) };
	return s;
}

describe('rateLimiterCheck', () => {
	it('passes the wired chain', () => {
		expect(rateLimiterCheck(limiter()).pass).toBe(true);
	});

	it('asks for a client first', () => {
		let s = limiter();
		s = { ...s, pieces: s.pieces.filter((p) => p.kind !== 'client') };
		const r = rateLimiterCheck(s);
		expect(r.pass).toBe(false);
		expect(r.message).toMatch(/client/i);
	});

	it('asks for two services, not one', () => {
		let s = emptyState();
		s = place(s, 'client', 0, 0, 'c');
		s = place(s, 'service', 1, 0, 'gateway');
		s = place(s, 'store', 2, 0, 'counter');
		const r = rateLimiterCheck(s);
		expect(r.pass).toBe(false);
		expect(r.message).toMatch(/two services/i);
	});

	it('fails when the pieces are not wired in a line', () => {
		let s = limiter();
		s = { ...s, links: [] };
		const r = rateLimiterCheck(s);
		expect(r.pass).toBe(false);
		expect(r.message).toMatch(/wire/i);
	});

	it('fails when a link on the path has no interface label', () => {
		let s = limiter();
		s = { ...s, links: s.links.map((l, i) => (i === 0 ? { ...l, label: '' } : l)) };
		const r = rateLimiterCheck(s);
		expect(r.pass).toBe(false);
		expect(r.message).toMatch(/label/i);
	});
});

describe('cacheCheck', () => {
	function cached(): BuildState {
		let s = emptyState();
		s = place(s, 'client', 0, 0, 'c');
		s = place(s, 'service', 1, 0, 'service');
		s = place(s, 'cache', 2, 0, 'cache');
		s = place(s, 'store', 3, 0, 'store');
		s = addLink(s, 'c', 'service', 'l1');
		s = addLink(s, 'service', 'cache', 'l2');
		s = addLink(s, 'cache', 'store', 'l3');
		s = { ...s, links: s.links.map((l) => ({ ...l, label: 'read' })) };
		return s;
	}

	it('passes the read path through the cache', () => {
		expect(cacheCheck(cached()).pass).toBe(true);
	});

	it('asks for a cache when there is none', () => {
		let s = cached();
		s = { ...s, pieces: s.pieces.filter((p) => p.kind !== 'cache') };
		const r = cacheCheck(s);
		expect(r.pass).toBe(false);
		expect(r.message).toMatch(/cache/i);
	});

	it('fails when the service reaches the store directly', () => {
		let s = cached();
		s = addLink(s, 'service', 'store', 'l4');
		const r = cacheCheck(s);
		expect(r.pass).toBe(false);
		expect(r.message).toMatch(/straight to the store/i);
	});

	it('fails when the read path is not wired through the cache', () => {
		let s = cached();
		s = { ...s, links: [] };
		const r = cacheCheck(s);
		expect(r.pass).toBe(false);
		expect(r.message).toMatch(/wire/i);
	});
});
