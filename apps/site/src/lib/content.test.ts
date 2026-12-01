import { describe, expect, it } from 'vitest';
import { allModules } from '@m2m/curriculum';
import { hasContent, loadDoc } from './content';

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

	it('turns a fenced mermaid block into a mermaid div, not a code block', () => {
		const html = loadDoc('00')?.html ?? '';
		expect(html).toContain('class="mermaid"');
		expect(html).not.toContain('language-mermaid');
	});
});
