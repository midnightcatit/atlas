import { describe, expect, it } from 'vitest';
import {
	ADMIN_ONLY_PATHS,
	GATED_PATHS,
	isAdminOnlyPath,
	isAdminPath,
	isGatedPath,
	mayViewPath,
	pathTier,
	redactGatedLinks,
	type Viewer,
} from './gated';

const ANON: Viewer = { allowed: false, admin: false };
const ALLOWED: Viewer = { allowed: true, admin: false };
const ADMIN: Viewer = { allowed: true, admin: true };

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

describe('isAdminOnlyPath', () => {
	it('covers the whole runtime track, in every spelling a browser or the build may use', () => {
		for (const prefix of ADMIN_ONLY_PATHS) {
			expect(isAdminOnlyPath(prefix)).toBe(true);
			expect(isAdminOnlyPath(`${prefix}/`)).toBe(true);
			expect(isAdminOnlyPath(`${prefix}.html`)).toBe(true);
			expect(isAdminOnlyPath(`${prefix}/xla-and-hlo`)).toBe(true);
			expect(isAdminOnlyPath(`${prefix}/xla-and-hlo.html`)).toBe(true);
			expect(isAdminOnlyPath(`${prefix}/xla-and-hlo/`)).toBe(true);
		}
	});

	it('leaves the rest of the site open, and a lookalike is not caught', () => {
		expect(isAdminOnlyPath('/')).toBe(false);
		expect(isAdminOnlyPath('/runtimes')).toBe(false);
		expect(isAdminOnlyPath('/runtime-notes')).toBe(false);
		expect(isAdminOnlyPath('/foundations/combinational-logic')).toBe(false);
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

describe('pathTier and mayViewPath', () => {
	it('gives the runtime track the admin tier and the rest the public tier', () => {
		expect(pathTier('/runtime')).toBe('admin');
		expect(pathTier('/runtime/xla-and-hlo')).toBe('admin');
		expect(pathTier('/runtime/interview-drill')).toBe('admin');
		expect(pathTier('/foundations/combinational-logic')).toBe('public');
		expect(pathTier('/')).toBe('public');
	});

	it('lets an admin open the runtime track and refuses an allowed reader who is not one', () => {
		expect(mayViewPath('/runtime/xla-and-hlo', ADMIN)).toBe(true);
		expect(mayViewPath('/runtime/xla-and-hlo', ALLOWED)).toBe(false);
		expect(mayViewPath('/runtime/xla-and-hlo', ANON)).toBe(false);
		expect(mayViewPath('/foundations/combinational-logic', ANON)).toBe(true);
		expect(mayViewPath('/foundations/combinational-logic', ALLOWED)).toBe(true);
	});
});

describe('redactGatedLinks', () => {
	it('drops a list item that points at a page the viewer may not open, and nothing else', () => {
		const gated = GATED_PATHS[0];
		const html = `<ul><li><a href="/foundations/combinational-logic">Combinational logic</a>: open.</li><li><a href="${gated}">A private page</a>: held back.</li></ul>`;
		const out = redactGatedLinks(html, ANON);
		expect(out).toContain('Combinational logic');
		expect(out).not.toContain(gated);
		expect(out).not.toContain('A private page');
	});

	it('unwraps an inline link to a hidden page but keeps its text', () => {
		const gated = GATED_PATHS[1];
		const out = redactGatedLinks(
			`<p>Read this, then jump to <a href="${gated}">the drill</a>.</p>`,
			ANON,
		);
		expect(out).not.toContain('<a');
		expect(out).not.toContain(gated);
		expect(out).toContain('the drill');
	});

	it('hides the runtime track from an allowed reader who is not an admin', () => {
		const html = `<p>See <a href="/runtime/xla-and-hlo">XLA and HLO</a> next.</p>`;
		const out = redactGatedLinks(html, ALLOWED);
		expect(out).not.toContain('/runtime/');
		expect(out).not.toContain('<a');
		expect(out).toContain('XLA and HLO');
	});

	it('leaves an admin reader every link unchanged', () => {
		const html = `<ul><li><a href="/runtime/xla-and-hlo">XLA and HLO</a>: open to an admin.</li></ul>`;
		expect(redactGatedLinks(html, ADMIN)).toBe(html);
	});
});
