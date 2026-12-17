import { describe, expect, it } from 'vitest';
import { GATED_PATHS, isAdminPath, isGatedPath, redactGatedLinks } from './gated';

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

describe('redactGatedLinks', () => {
	it('drops a list item that points at a gated page, and nothing else', () => {
		const gated = GATED_PATHS[0];
		const html = `<ul><li><a href="/runtime/the-runtime-work">The runtime work</a>: the story.</li><li><a href="${gated}">A private page</a>: held back.</li></ul>`;
		const out = redactGatedLinks(html);
		expect(out).toContain('The runtime work');
		expect(out).not.toContain(gated);
		expect(out).not.toContain('A private page');
	});

	it('unwraps an inline link to a gated page but keeps its text', () => {
		const gated = GATED_PATHS[1];
		const out = redactGatedLinks(`<p>Read this, then jump to <a href="${gated}">the drill</a>.</p>`);
		expect(out).not.toContain('<a');
		expect(out).not.toContain(gated);
		expect(out).toContain('the drill');
	});
});
