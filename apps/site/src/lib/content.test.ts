import { describe, expect, it } from 'vitest';
import { allModules } from '@m2m/curriculum';
import { hasContent, loadDoc, renderMarkdown } from './content';

describe('module content', () => {
	it('gives every built module front-matter that matches the spine', () => {
		for (const m of allModules) {
			if (m.status !== 'built') continue;
			const doc = loadDoc(m.id);
			expect(doc, `module ${m.id} is built but has no content`).not.toBeNull();
			expect(doc!.meta.status).toBe('built');
			expect(doc!.meta.last_reviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(doc!.meta.references?.length ?? 0).toBeGreaterThan(0);
			expect(hasContent(m.id)).toBe(true);
		}
	});

	it('renders a fenced code block as code, with its language class', () => {
		const { html } = renderMarkdown('```rust\nfn main() {}\n```');
		expect(html).toContain('<code');
		expect(html).toContain('language-rust');
	});

	it('turns [[term]] into a plain-English popover', () => {
		const html = loadDoc('02')?.html ?? '';
		expect(html).toContain('class="term"');
		expect(html).toContain('class="term-def"');
	});

	it('turns :::plain blocks into a plain-terms callout', () => {
		const html = loadDoc('02')?.html ?? '';
		expect(html).toContain('class="plain"');
		expect(html).toContain('In plain terms');
	});

	it('splits :::figure[slug] markers into figure segments', () => {
		const slugs = (loadDoc('02')?.segments ?? [])
			.filter((s) => s.kind === 'figure')
			.map((s) => (s.kind === 'figure' ? s.slug : ''));
		expect(slugs).toContain('state-machine');
		expect(slugs).toContain('clock-budget');
	});

	it('turns :::check blocks into a self-check disclosure', () => {
		const { html } = renderMarkdown(':::check[Why does it work?]\nBecause of the loop.\n:::');
		expect(html).toContain('<details class="check"');
		expect(html).toContain('Why does it work?');
	});

	it('turns :::plain-read into the plain-read box', () => {
		const { html } = renderMarkdown(':::plain-read\nAll of it in plain terms.\n:::');
		expect(html).toContain('class="plain-read"');
	});
});
