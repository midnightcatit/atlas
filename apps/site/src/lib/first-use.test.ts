import { describe, expect, it } from 'vitest';
import { GLOSSARY } from './glossary';
import {
	FIRST_USE_ALLOWLIST,
	FIRST_USE_FOLLOWUP,
	analyzeFirstUse,
	type DocInput,
} from './first-use';

/**
 * The comprehension guard. A glossary term should be linked with `[[term]]` on
 * its first use in a document, so a reader is never stopped by a noun the site
 * never explained at that point. The drift test in glossary.test.ts checks the
 * other direction (a wrapped term that resolves); this checks a defined term that
 * is used but not wrapped at first use.
 *
 * Every markdown file the site renders, read the same eager way the content
 * pipeline reads them: modules, journeys, their drill-downs, the guided projects,
 * and the system designs.
 */
const files = import.meta.glob('../content/**/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

const docs: DocInput[] = Object.entries(files).map(([path, text]) => ({ path, text }));

const report = analyzeFirstUse(docs);

describe('first-use guard', () => {
	it('reads the content it is meant to check', () => {
		expect(docs.length).toBeGreaterThan(100);
	});

	it('links every enforced term on first use', () => {
		const enforcedViolations = report.violations.filter((v) => report.enforced.includes(v.term));
		const backlogModules = new Set(
			report.violations.filter((v) => report.followup.includes(v.term)).map((v) => v.path),
		);
		console.log(
			`first-use: ${docs.length} documents, ${report.enforced.length} terms enforced, ` +
				`${report.allowlisted.length} allowlisted, ${report.aliases.length} aliases, ` +
				`${report.followup.length} in the backlog across ${backlogModules.size} documents.`,
		);
		const detail = enforcedViolations
			.map((v) => `${v.path}: "${v.term}" first used bare. ${v.snippet}`)
			.join('\n');
		expect(
			enforcedViolations.map((v) => `${v.path} :: ${v.term}`),
			`a defined term is used bare on first use:\n${detail}\n\n` +
				'Wrap it with [[term]] on first use, or, if the word is everyday ' +
				'English, add it to FIRST_USE_ALLOWLIST.',
		).toEqual([]);
	});

	it('keeps the allowlist and the backlog honest', () => {
		// A typo here would silently excuse nothing, so every entry must be a real
		// glossary key. The backlog is jargon with a bare first use today; it is
		// recorded so the guard is green from the start, and is meant to shrink.
		for (const term of FIRST_USE_ALLOWLIST) expect(GLOSSARY[term], term).toBeDefined();
		for (const term of FIRST_USE_FOLLOWUP) expect(GLOSSARY[term], term).toBeDefined();
		expect(new Set(FIRST_USE_ALLOWLIST).size).toBe(FIRST_USE_ALLOWLIST.length);
		expect(new Set(FIRST_USE_FOLLOWUP).size).toBe(FIRST_USE_FOLLOWUP.length);
		// The guard must keep enforcing a real set, not be whittled to nothing.
		expect(report.enforced.length).toBeGreaterThan(200);
	});
});

describe('first-use accuracy', () => {
	// A tiny glossary so the cases are exact: every term enforced, nothing excused.
	const glossary = { 'cache line': 'x', cache: 'y', clock: 'z' };
	const run = (text: string) =>
		analyzeFirstUse([{ path: 'm.md', text }], { glossary, allowlist: [], followup: [] });
	const bare = (text: string) => run(text).violations.map((v) => v.term);

	it('does not flag a term wrapped as part of a longer phrase', () => {
		expect(bare('A [[cache line]] holds 64 bytes.')).toEqual([]);
	});

	it('counts the longest term, not its substring, on a bare use', () => {
		// "cache line" is matched whole, so a bare "cache" inside it is not a
		// separate bare use of the shorter term.
		expect(bare('A cache line holds 64 bytes.')).toEqual(['cache line']);
	});

	it('ignores code blocks, inline code, and front matter', () => {
		expect(bare('```\na cache line here\n```\nA [[cache line]].')).toEqual([]);
		expect(bare('Run `cache line` now, then a [[cache line]].')).toEqual([]);
		expect(bare('---\ntitle: cache line\n---\nA [[cache line]].')).toEqual([]);
	});

	it('ignores headings, which are titles and never wrapped', () => {
		// A heading is not prose a reader is stopped by, and a term is never
		// wrapped inside one, so the first bare use is the body use below it.
		expect(bare('## Cache line\n\nA [[cache line]].')).toEqual([]);
		expect(bare('## Cache line\n\nA cache line here.')).toEqual(['cache line']);
	});

	it('ignores an inline link label, which cannot be wrapped', () => {
		// A term inside `[label](url)` is a link, not prose, and wrapping it would
		// break the link, so it is skipped and the body use below it is the first.
		expect(bare('See [the cache line](http://x). A [[cache line]].')).toEqual([]);
		expect(bare('See [the cache line](http://x). A cache line here.')).toEqual(['cache line']);
		expect(bare('See ![cache line](http://x.png) now.')).toEqual([]);
	});

	it('flags a bare use that comes before the wrap', () => {
		expect(bare('A cache line, then a [[cache line]].')).toEqual(['cache line']);
		expect(bare('A [[cache line]], then a bare cache line.')).toEqual([]);
	});
});
