import { describe, expect, it } from 'vitest';
import { GATED_PATHS, isAdminPath, isGatedPath } from './gated';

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

describe('isAdminPath', () => {
	it('matches the admin page in the spellings a browser or the build may use', () => {
		expect(isAdminPath('/admin')).toBe(true);
		expect(isAdminPath('/admin/')).toBe(true);
		expect(isAdminPath('/admin.html')).toBe(true);
		expect(isAdminPath('/admin/index.html')).toBe(true);
		expect(isAdminPath('/admin/api/grants')).toBe(true);
	});

	it('leaves the rest of the site open', () => {
		expect(isAdminPath('/')).toBe(false);
		expect(isAdminPath('/administrator')).toBe(false);
		expect(isAdminPath('/runtime/interview-drill')).toBe(false);
	});
});
