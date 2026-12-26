import { describe, expect, it } from 'vitest';
import { registerReadHtml, registerReadSegments, renderMarkdown } from './render';
import {
	BEGINNER_MIN_WORDS,
	HURRY_MIN_WORDS,
	REGISTER_GUARD_ENFORCE,
	analyzeRegisters,
	countWords,
	extractRegisterBody,
	figureSlugs,
	hasClick,
	registerWordCounts,
	type RegisterDoc,
} from './registers';

/**
 * The register mechanism end to end. The in-a-hurry and from-zero reads are
 * authored reads of their own, pulled out of the body and shown on their own,
 * with the figures and the click panel carried along. A document with no block for
 * a register yields null, so the page falls back to the full read there.
 */
describe('register reads', () => {
	const body = [
		'Intro line.',
		'',
		':::hurry[In a hurry]',
		'A complete summary of the whole thing, short and self-contained.',
		':::',
		'',
		':::beginner[Like I am new]',
		'Start from zero, with a [[cache]] as the first idea.',
		':::',
		'',
		':::figure[clock-budget]',
		'',
		':::click[Where the click is]',
		'The click is a request on the wire now.',
		':::',
	].join('\n');

	it('pulls each register block out of the full read and renders it on its own', () => {
		const out = renderMarkdown(body);
		expect(out.hurry).not.toBeNull();
		expect(out.beginner).not.toBeNull();
		// The full read is unchanged: the block is stripped, the click stays.
		expect(out.html).not.toContain('class="hurry"');
		expect(out.html).not.toContain('class="beginner"');
		expect(out.html).toContain('class="click"');
	});

	it('carries the block, the figures and the click panel into each register read', () => {
		const out = renderMarkdown(body);
		const hurry = out.hurry!.segments;
		expect(hurry[0]).toMatchObject({ kind: 'html' });
		expect((hurry[0] as { html: string }).html).toContain('class="hurry"');
		expect(hurry.some((s) => s.kind === 'figure' && s.slug === 'clock-budget')).toBe(true);
		const last = hurry[hurry.length - 1] as { kind: string; html: string };
		expect(last.kind).toBe('html');
		expect(last.html).toContain('class="click"');
		// A term inside the block resolves to a popover, like anywhere else.
		const beginnerBlock = out.beginner!.segments[0] as { html: string };
		expect(beginnerBlock.html).toContain('class="term"');
	});

	it('yields null for a register a document does not author, for the full-read fallback', () => {
		const out = renderMarkdown('Just prose, no register blocks.');
		expect(out.hurry).toBeNull();
		expect(out.beginner).toBeNull();
	});
});

describe('register guard analyzer', () => {
	const doc = (text: string, kind: 'module' | 'design' = 'module'): RegisterDoc => ({
		path: 'content/x.md',
		kind,
		text,
	});
	const long = (n: number) => 'word '.repeat(n);

	it('reads a block body out of the raw markdown and counts its words', () => {
		const text = `prose\n\n:::hurry[In a hurry]\n${long(160)}\n:::`;
		expect(countWords(extractRegisterBody(text, 'hurry')!)).toBe(160);
		expect(registerWordCounts(text).hurry).toBe(160);
		expect(registerWordCounts(text).beginner).toBeNull();
	});

	it('flags a missing block and an under-length block, with counts and the minimum', () => {
		const docs = [
			doc(
				`:::hurry[In a hurry]\n${long(160)}\n:::\n\n:::beginner[Like I am new]\n${long(50)}\n:::`,
				'module',
			),
			doc('no blocks at all', 'design'),
		];
		const r = analyzeRegisters(docs);
		expect(r.modules).toBe(1);
		expect(r.designs).toBe(1);
		expect(r.missingHurry).toBe(1);
		expect(r.missingBeginner).toBe(1);
		// The 50-word beginner block is short; the 160-word hurry block is fine.
		expect(r.shortBeginner).toBe(1);
		expect(r.shortHurry).toBe(0);
		const short = r.findings.find((f) => f.reason === 'under-length')!;
		expect(short.words).toBe(50);
		expect(short.min).toBe(BEGINNER_MIN_WORDS);
		expect(short.register).toBe('beginner');
		expect(r.findings.filter((f) => f.reason === 'missing').every((f) => f.kind === 'design')).toBe(
			true,
		);
	});

	it('enforces the guard, with the switch on', () => {
		// Every module and design now carries both register reads, so the guard fails
		// a missing or under-length block instead of only reporting it.
		expect(REGISTER_GUARD_ENFORCE).toBe(true);
	});

	it('finds the figures and the click panel a register read needs', () => {
		const md = ':::figure[clock-budget]\n\n:::click[Here]\nA line.\n:::';
		expect(figureSlugs(md)).toEqual(['clock-budget']);
		expect(hasClick(md)).toBe(true);
	});

	it('skips a module on the new content model, which has no register reads', () => {
		const docs: RegisterDoc[] = [
			{
				path: 'content/62.md',
				kind: 'module',
				text: '---\ntemplate: sections\n---\nno register blocks here',
			},
			{ path: 'content/09.md', kind: 'module', text: 'no register blocks here either' },
		];
		const r = analyzeRegisters(docs);
		expect(r.migrated).toBe(1);
		// Only the unmigrated module is checked, so only it has findings.
		expect(r.modules).toBe(1);
		expect(r.findings.every((f) => f.path === 'content/09.md')).toBe(true);
	});
});

describe('pattern module 12 register shape', () => {
	it('renders a complete read in each register, with a figure and the click panel', async () => {
		const { loadDoc } = await import('./content');
		const doc = await loadDoc('12');
		expect(doc, 'module 12 has no content').not.toBeNull();
		const hurryBody = extractRegisterBody(await raw('12'), 'hurry');
		const beginnerBody = extractRegisterBody(await raw('12'), 'beginner');
		expect(countWords(hurryBody!)).toBeGreaterThanOrEqual(HURRY_MIN_WORDS);
		expect(countWords(beginnerBody!)).toBeGreaterThanOrEqual(BEGINNER_MIN_WORDS);

		// Each register read carries a figure and the click panel, so the read is
		// complete on its own, not just the authored block.
		for (const read of [doc!.hurry!, doc!.beginner!]) {
			expect(read.segments.some((s) => s.kind === 'figure')).toBe(true);
			expect(read.segments.some((s) => s.kind === 'html' && s.html.includes('class="click"'))).toBe(
				true,
			);
		}

		// The word count each register shows, rendered: the full read, the summary,
		// and the from-zero read. Printed so the report can state the numbers.
		const full = countWords(segmentsText(doc!.segments));
		const hurry = countWords(segmentsText(doc!.hurry!.segments));
		const beginner = countWords(segmentsText(doc!.beginner!.segments));
		console.log(
			`register reads for module 12: full ${full} words, in a hurry ${hurry} words, like I'm new ${beginner} words`,
		);
		expect(hurry).toBeGreaterThanOrEqual(HURRY_MIN_WORDS);
		expect(beginner).toBeGreaterThanOrEqual(BEGINNER_MIN_WORDS);
	});

	it('falls back to the full read for a document with no authored block', async () => {
		const { extractRegisterBlocks } = await import('./render');
		// Synthetic, so the test does not depend on which documents are authored yet:
		// a body with no register blocks yields null for both, and the page then shows
		// the full read there rather than a thinned subset.
		const { hurry, beginner } = extractRegisterBlocks(
			'## A section\n\nJust prose, with no register blocks.',
		);
		expect(hurry).toBeNull();
		expect(beginner).toBeNull();
	});

	async function raw(id: string): Promise<string> {
		const { readFile } = await import('node:fs/promises');
		return readFile(new URL(`../content/${id}.md`, import.meta.url), 'utf8');
	}
});

/**
 * The hint form of a register read, used by the practice drill. Unlike a page,
 * which renders the register's own aside, the hint supplies its own label, so
 * the aside and its title are dropped and the prose and the click panel stay.
 */
describe('registerReadHtml', () => {
	const body = [
		'Intro line.',
		'',
		':::hurry[In a hurry]',
		'A complete summary, short and self-contained.',
		':::',
		'',
		':::click[Where the click is]',
		'The click is a request on the wire now.',
		':::',
	].join('\n');

	it('unwraps the register aside and drops its title, keeping the prose and the click', () => {
		const out = renderMarkdown(body);
		const html = registerReadHtml(out.hurry);
		expect(html).not.toContain('class="hurry"');
		expect(html).not.toContain('In a hurry');
		expect(html).toContain('A complete summary, short and self-contained.');
		expect(html).toContain('class="click"');
	});

	it('is empty for no read', () => {
		expect(registerReadHtml(null)).toBe('');
	});
});

/**
 * The segment form of a register read, used by the practice hint. The hint draws
 * the read with the same segment renderer the module and design pages use, so a
 * figure inside the read has to survive as a figure segment rather than being
 * dropped with the html-only form.
 */
describe('registerReadSegments', () => {
	const body = [
		'Intro line.',
		'',
		':::hurry[In a hurry]',
		'A complete summary, short and self-contained.',
		':::',
		'',
		':::figure[clock-budget]',
		'',
		':::click[Where the click is]',
		'The click is a request on the wire now.',
		':::',
	].join('\n');

	it('keeps the figure inside the read, and unwraps the aside and title', () => {
		const out = renderMarkdown(body);
		const segs = registerReadSegments(out.hurry);
		const html = segs
			.filter((s): s is { kind: 'html'; html: string } => s.kind === 'html')
			.map((s) => s.html)
			.join('\n');
		expect(html).not.toContain('class="hurry"');
		expect(html).not.toContain('In a hurry');
		expect(html).toContain('A complete summary, short and self-contained.');
		expect(html).toContain('class="click"');
		// The figure in the read is kept as a segment, so the hint can draw it.
		expect(segs.some((s) => s.kind === 'figure' && s.slug === 'clock-budget')).toBe(true);
	});

	it('is empty for no read', () => {
		expect(registerReadSegments(null)).toEqual([]);
	});

	it('keeps the figure in a real module read (module 12)', async () => {
		const { loadDoc } = await import('./content');
		const doc = await loadDoc('12');
		expect(doc?.hurry, 'module 12 has no in-a-hurry read').not.toBeNull();
		expect(registerReadSegments(doc!.hurry).some((s) => s.kind === 'figure')).toBe(true);
	});
});

/** The visible text of a register read: html stripped of tags, figures as a word. */
function segmentsText(segments: { kind: string; html?: string; slug?: string }[]): string {
	return segments
		.map((s) =>
			s.kind === 'html' ? (s.html ?? '').replace(/<[^>]+>/g, ' ') : ` figure ${s.slug} `,
		)
		.join(' ');
}
