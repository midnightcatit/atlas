import { describe, expect, it } from 'vitest';
import { traceStepKey } from './traceStepKey';

describe('traceStepKey', () => {
	it('keeps steps with the same title distinct when they carry ids', () => {
		const steps = [
			{ id: 'f1', title: 'Follower' },
			{ id: 'f2', title: 'Follower' },
			{ id: 'f3', title: 'Follower' },
		];
		const keys = steps.map((step, i) => traceStepKey(step, i));
		expect(new Set(keys).size).toBe(steps.length);
	});

	it('falls back to the index for steps without an id', () => {
		const steps = [{ title: 'p50' }, { title: 'p90' }];
		expect(steps.map((step, i) => traceStepKey(step, i))).toEqual([0, 1]);
	});
});
