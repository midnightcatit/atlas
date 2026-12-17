import { describe, expect, it } from 'vitest';
import { GATED_PATHS, isGatedPath } from './gated';

describe('isGatedPath', () => {
	it('gates each configured path in the spellings a browser or the build may use', () => {
		for (const gated of GATED_PATHS) {
			expect(isGatedPath(gated)).toBe(true);
			expect(isGatedPath(`${gated}.html`)).toBe(true);
			expect(isGatedPath(`${gated}/`)).toBe(true);
			expect(isGatedPath(`${gated}/index.html`)).toBe(true);
		}
	});

	it('leaves the rest of the site open', () => {
		expect(isGatedPath('/')).toBe(false);
		expect(isGatedPath('/runtime')).toBe(false);
		expect(isGatedPath('/runtime/shedding-and-tuning')).toBe(false);
		expect(isGatedPath('/runtime/shedding-and-tuning.html')).toBe(false);
		expect(isGatedPath('/foundations/combinational-logic')).toBe(false);
	});

	it('does not catch a sibling whose name merely starts the same way', () => {
		expect(isGatedPath('/runtime/interview-drills')).toBe(false);
		expect(isGatedPath('/runtime/interview-drill-notes')).toBe(false);
		expect(isGatedPath('/runtime/defend-your-workshop')).toBe(false);
		expect(isGatedPath('/runtime/interview-drill-notes.html')).toBe(false);
	});
});
