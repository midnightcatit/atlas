import { describe, expect, it } from 'vitest';
import { parseFrontmatter } from './frontmatter';

const sample = `---
status: built
last_reviewed: 2026-12-01
diagram: true
references:
  - First source
  - "Quoted, source"
---
# Body

Text.
`;

describe('parseFrontmatter', () => {
	it('reads the scalar fields', () => {
		const { meta } = parseFrontmatter(sample);
		expect(meta.status).toBe('built');
		expect(meta.last_reviewed).toBe('2026-12-01');
		expect(meta.diagram).toBe(true);
	});

	it('reads a reference list, unquoting each item', () => {
		expect(parseFrontmatter(sample).meta.references).toEqual(['First source', 'Quoted, source']);
	});

	it('returns the body without the front-matter', () => {
		expect(parseFrontmatter(sample).body.startsWith('# Body')).toBe(true);
	});

	it('treats a document with no front-matter as all body', () => {
		const { meta, body } = parseFrontmatter('# No front matter\n');
		expect(meta).toEqual({});
		expect(body).toBe('# No front matter\n');
	});
});
