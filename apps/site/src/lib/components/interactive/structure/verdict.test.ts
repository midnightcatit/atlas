import { describe, expect, it } from 'vitest';
import { hashKey, verdict, type ArrayState, type HashState, type ListState } from './verdict';

const arraySpec = { kind: 'array' as const, doubling: true };
const fixedArraySpec = { kind: 'array' as const, doubling: false };
const listSpec = { kind: 'linked-list' as const, tail: false, doubly: false };
const tailListSpec = { kind: 'linked-list' as const, tail: true, doubly: false };
const doublyListSpec = { kind: 'linked-list' as const, tail: true, doubly: true };
const hashSpec = { kind: 'hash-table' as const, buckets: 4 };

const array = (values: string[], capacity = values.length): ArrayState => ({
	kind: 'array',
	items: values.map((value, i) => ({ id: `a${i + 1}`, value })),
	capacity,
});
const list = (...values: string[]): ListState => ({
	kind: 'linked-list',
	nodes: values.map((value, i) => ({ id: `n${i + 1}`, value })),
});
const hash = (buckets: string[][]): HashState => ({ kind: 'hash-table', buckets });

describe('array verdicts', () => {
	it('writes into a free slot in constant time', () => {
		const v = verdict(arraySpec, array(['A', 'B'], 4), { kind: 'insert', value: 'C' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1)');
	});

	it('doubles a full buffer, and says the append is amortized constant', () => {
		const v = verdict(arraySpec, array(['A', 'B', 'C', 'D']), { kind: 'insert', value: 'E' });
		expect(v.valid).toBe(true);
		expect(v.cost).toContain('amortized');
	});

	it('refuses an append to a full buffer that does not grow', () => {
		const v = verdict(fixedArraySpec, array(['A', 'B']), { kind: 'insert', value: 'C' });
		expect(v.valid).toBe(false);
	});

	it('costs linear time to insert in the middle, because the tail shifts', () => {
		const v = verdict(arraySpec, array(['A', 'B', 'C'], 8), { kind: 'insert', value: 'X', index: 1 });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(n)');
	});

	it('refuses an insert past the end', () => {
		const v = verdict(arraySpec, array(['A', 'B'], 4), { kind: 'insert', value: 'X', index: 5 });
		expect(v.valid).toBe(false);
	});

	it('refuses a delete outside the array', () => {
		expect(verdict(arraySpec, array(['A']), { kind: 'delete', index: 3 }).valid).toBe(false);
	});

	it('reaches an index in constant time and scans for a value in linear time', () => {
		const byIndex = verdict(arraySpec, array(['A', 'B', 'C'], 8), { kind: 'lookup', index: 2 });
		expect(byIndex.valid).toBe(true);
		expect(byIndex.cost).toBe('O(1)');
		const byValue = verdict(arraySpec, array(['A', 'B', 'C'], 8), { kind: 'lookup', value: 'C' });
		expect(byValue.valid).toBe(true);
		expect(byValue.cost).toBe('O(n)');
	});

	it('refuses a lookup at an index that is not there', () => {
		expect(verdict(arraySpec, array(['A']), { kind: 'lookup', index: 4 }).valid).toBe(false);
	});
});

describe('linked list verdicts', () => {
	it('inserts at the head in constant time', () => {
		const v = verdict(listSpec, list('A', 'B'), { kind: 'insert', value: 'Z', index: 0 });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1)');
	});

	it('walks the whole list to insert at the tail when there is no tail pointer', () => {
		const v = verdict(listSpec, list('A', 'B', 'C'), { kind: 'insert', value: 'Z', index: 3 });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(n)');
	});

	it('inserts at the tail in constant time when a tail pointer is kept', () => {
		const v = verdict(tailListSpec, list('A', 'B', 'C'), { kind: 'insert', value: 'Z', index: 3 });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1)');
	});

	it('walks to a middle position to splice', () => {
		const v = verdict(listSpec, list('A', 'B', 'C'), { kind: 'insert', value: 'Z', index: 2 });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(n)');
	});

	it('removes the head in constant time', () => {
		expect(verdict(listSpec, list('A', 'B'), { kind: 'delete', index: 0 }).cost).toBe('O(1)');
	});

	it('walks to the last node to remove the tail without a back-pointer', () => {
		expect(verdict(listSpec, list('A', 'B', 'C'), { kind: 'delete', index: 2 }).cost).toBe('O(n)');
	});

	it('removes the tail in constant time with a back-pointer', () => {
		expect(verdict(doublyListSpec, list('A', 'B', 'C'), { kind: 'delete', index: 2 }).cost).toBe('O(1)');
	});

	it('reaches the head in constant time and a later node in linear time', () => {
		expect(verdict(listSpec, list('A', 'B', 'C'), { kind: 'lookup', index: 0 }).cost).toBe('O(1)');
		expect(verdict(listSpec, list('A', 'B', 'C'), { kind: 'lookup', index: 2 }).cost).toBe('O(n)');
	});

	it('refuses an insert past the end', () => {
		expect(verdict(listSpec, list('A'), { kind: 'insert', value: 'Z', index: 5 }).valid).toBe(false);
	});
});

describe('hash table verdicts', () => {
	it('hashes a key to its bucket and reports average constant time', () => {
		const v = verdict(hashSpec, hash([[], [], [], []]), { kind: 'insert', value: 'cat' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1) average');
		expect(v.why).toContain(`bucket ${hashKey('cat', 4)}`);
	});

	it('names the chain when a key collides', () => {
		// dog and owl both hash to bucket 2 with four buckets.
		expect(hashKey('dog', 4)).toBe(hashKey('owl', 4));
		const b = hashKey('dog', 4);
		const buckets = [[], [], ['dog'], []];
		const v = verdict(hashSpec, hash(buckets), { kind: 'insert', value: 'owl' });
		expect(v.valid).toBe(true);
		expect(v.why).toContain(`bucket ${b}`);
		expect(v.why).toContain('chain');
	});

	it('counts the comparisons a lookup makes down a chain', () => {
		const b = hashKey('dog', 4);
		const buckets = [[], [], ['dog', 'owl'], []];
		const v = verdict(hashSpec, hash(buckets), { kind: 'lookup', value: 'owl' });
		expect(v.valid).toBe(true);
		expect(v.why).toContain('2 comparisons');
	});

	it('reports a missing key as a valid lookup that finds nothing', () => {
		const v = verdict(hashSpec, hash([[], [], ['dog'], []]), { kind: 'lookup', value: 'ant' });
		expect(v.valid).toBe(true);
		expect(v.why).toContain('does not hold it');
	});

	it('lets a pinned bucket force a collision on purpose', () => {
		const v = verdict(hashSpec, hash([[], [], [], []]), { kind: 'insert', value: 'ant', bucket: 2 });
		expect(v.why).toContain('bucket 2');
	});

	it('reports a delete of a missing key as a no-op that is still possible', () => {
		const v = verdict(hashSpec, hash([[], [], [], []]), { kind: 'delete', value: 'ant' });
		expect(v.valid).toBe(true);
		expect(v.why).toContain('nothing to remove');
	});

	it('refuses a pinned bucket that is outside the table', () => {
		const v = verdict(hashSpec, hash([[], [], [], []]), { kind: 'insert', value: 'ant', bucket: 9 });
		expect(v.valid).toBe(false);
	});
});

describe('the verdict core', () => {
	it('is pure: the same inputs give the same answer', () => {
		const state = array(['A', 'B'], 4);
		const a = verdict(arraySpec, state, { kind: 'insert', value: 'C' });
		const b = verdict(arraySpec, state, { kind: 'insert', value: 'C' });
		expect(a).toEqual(b);
	});

	it('refuses a spec and a state for different structures', () => {
		const v = verdict(arraySpec, list('A'), { kind: 'lookup', index: 0 });
		expect(v.valid).toBe(false);
	});

	it('never uses an em dash in the explanation', () => {
		const emDash = '\u2014';
		const samples = [
			verdict(arraySpec, array(['A', 'B', 'C', 'D']), { kind: 'insert', value: 'E' }),
			verdict(listSpec, list('A', 'B'), { kind: 'insert', value: 'Z', index: 2 }),
			verdict(hashSpec, hash([[], [], ['dog'], []]), { kind: 'lookup', value: 'owl' }),
		];
		for (const v of samples) expect(v.why).not.toContain(emDash);
	});
});
