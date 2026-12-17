import { describe, expect, it } from 'vitest';
import { define } from './glossary';

/**
 * Every markdown file the site renders, read the same eager way the content
 * pipeline reads them, so the check covers modules, journeys, their drill-downs,
 * the guided projects, and the system designs.
 */
const files = import.meta.glob('../content/**/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

const TERM = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;

describe('glossary coverage', () => {
	it('reads the content it is meant to check', () => {
		expect(Object.keys(files).length).toBeGreaterThan(100);
	});

	it('defines every [[term]] the content uses', () => {
		const missing = new Map<string, string[]>();
		for (const [path, text] of Object.entries(files)) {
			for (const match of text.matchAll(TERM)) {
				const term = (match[1] ?? '').trim();
				if (!term || define(term)) continue;
				const where = missing.get(term) ?? [];
				where.push(path);
				missing.set(term, where);
			}
		}
		const terms = [...missing.keys()].sort();
		const detail = terms.map((t) => `${t} (${missing.get(t)!.join(', ')})`).join('\n');
		expect(terms, `terms used in content but missing from the glossary:\n${detail}`).toEqual([]);
	});
});
