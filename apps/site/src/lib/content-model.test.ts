import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderMarkdown, splitSections } from './render';
import {
	analyzeCoverage,
	analyzeInlineDefinitions,
	analyzePlainLanguage,
	coverageIssuesFor,
	heroBody,
	isDenseSentence,
	splitRawSections,
	type ModelDoc,
} from './content-model';
import { isSectionsTemplate } from './registers';
import { parseFrontmatter } from './frontmatter';

/** A document with the `template: sections` flag, so the guards read it. */
const sectionsDoc = (body: string): ModelDoc => ({
	path: 'content/x.md',
	text: `---\nstatus: built\ntemplate: sections\n---\n${body}`,
});

const plainDoc = (text: string): ModelDoc => ({ path: 'content/x.md', text });

describe('splitSections', () => {
	const md = [
		'Hero paragraph before any heading.',
		'',
		'## First section',
		'',
		'Body one.',
		'',
		':::figure[latency-ladder]',
		'',
		'## Second section',
		'',
		'### A subsection',
		'',
		'Body two.',
	].join('\n');

	it('takes the pre-heading prose as the hero and splits on the ## headings', () => {
		const { segments } = renderMarkdown(md);
		const { hero, sections } = splitSections(segments);
		expect(hero.some((s) => s.kind === 'html' && s.html.includes('Hero paragraph'))).toBe(true);
		expect(sections.map((s) => s.title)).toEqual(['First section', 'Second section']);
	});

	it('keeps a figure with its section and nests ### under its ##', () => {
		const { segments } = renderMarkdown(md);
		const { sections } = splitSections(segments);
		expect(
			sections[0]!.segments.some((s) => s.kind === 'figure' && s.slug === 'latency-ladder'),
		).toBe(true);
		expect(sections[1]!.children.map((c) => c.title)).toEqual(['A subsection']);
		expect(sections[1]!.children[0]!.segments.some((s) => s.kind === 'html')).toBe(true);
	});

	it('removes the heading markup from the section segments', () => {
		const { segments } = renderMarkdown(md);
		const { sections } = splitSections(segments);
		const html = sections[0]!.segments
			.filter((s): s is { kind: 'html'; html: string } => s.kind === 'html')
			.map((s) => s.html)
			.join('');
		expect(html).not.toContain('<h2');
		expect(sections[0]!.id).toBe('first-section');
	});
});

describe('hero and example directives', () => {
	it('renders :::hero as a hero callout', () => {
		const { html } = renderMarkdown(':::hero[In short]\nOne. Two. Three.\n:::');
		expect(html).toContain('class="hero"');
		expect(html).toContain('class="hero-title"');
		expect(html).toContain('One. Two. Three.');
	});

	it('renders :::example as a worked-example callout', () => {
		const { html } = renderMarkdown(':::example[Worked]\nA step, then another.\n:::');
		expect(html).toContain('class="example"');
		expect(html).toContain('class="example-title"');
		expect(html).toContain('A step, then another.');
	});
});

describe('splitRawSections', () => {
	it('returns the hero and the top-level sections from raw markdown', () => {
		const { hero, sections } = splitRawSections(
			'---\ntemplate: sections\n---\nintro prose\n\n## A\n\nbody a\n\n## B\n\nbody b',
		);
		expect(hero).toBe('intro prose');
		expect(sections.map((s) => s.title)).toEqual(['A', 'B']);
	});

	it('reads the hero block body', () => {
		expect(heroBody('x\n\n:::hero[Title]\nOne. Two. Three.\n:::\n')).toBe('One. Two. Three.');
		expect(heroBody('no hero here')).toBeNull();
	});
});

describe('inline-definition guard', () => {
	const glossary = { cache: 'x', metastability: 'y' };
	const base = (body: string) =>
		`---\ntemplate: sections\n---\n:::hero[T]\nAa. Bb. Cc.\n:::\n\n## S\n\n${body}`;
	const run = (body: string) =>
		analyzeInlineDefinitions([sectionsDoc(body)], { glossary, allowlist: [], followup: [] });

	it('flags a linked first use with no inline explanation', () => {
		const found = run('A [[cache]] holds bytes.');
		expect(found.map((f) => f.term)).toEqual(['cache']);
		expect(found[0]!.kind).toBe('linked-not-explained');
	});

	it('accepts a linked use the sentence explains', () => {
		expect(run('A [[cache]], which is small and close, holds bytes.')).toEqual([]);
		expect(run('A [[cache]] is a small fast memory.')).toEqual([]);
	});

	it('accepts a bare use the sentence explains, and flags one it does not', () => {
		expect(run('A cache is a small fast memory.')).toEqual([]);
		const found = run('The cache holds bytes.');
		expect(found.map((f) => f.kind)).toEqual(['bare']);
	});

	it('leaves a document with no template flag alone', () => {
		expect(
			analyzeInlineDefinitions([plainDoc('A [[cache]] holds bytes.')], {
				glossary,
				allowlist: [],
				followup: [],
			}),
		).toEqual([]);
	});
});

describe('plain-language guard', () => {
	it('flags a sentence over the length budget', () => {
		expect(isDenseSentence(`${'word '.repeat(50).trim()}.`)).toBe(true);
		expect(isDenseSentence('A short, clear sentence.')).toBe(false);
	});

	it('reports dense sentences only for documents on the new model', () => {
		const long = `${'word '.repeat(50).trim()}.`;
		const rep = analyzePlainLanguage([sectionsDoc(`## S\n\n${long}`)]);
		expect(rep.docs).toBe(1);
		expect(rep.dense.map((d) => d.words)).toEqual([50]);
		expect(analyzePlainLanguage([plainDoc(long)]).dense).toEqual([]);
	});

	it('groups three or more dense sentences in a row into a piled run', () => {
		const long = `${'word '.repeat(50).trim()}.`;
		const rep = analyzePlainLanguage([sectionsDoc(`## S\n\n${long} ${long} ${long}`)]);
		expect(rep.runs.length).toBe(1);
		expect(rep.runs[0]!.length).toBe(3);
	});
});

describe('coverage guard', () => {
	it('passes a module with a hero, a section, and a worked example', () => {
		const rep = analyzeCoverage([
			sectionsDoc(':::hero[T]\nAa. Bb. Cc.\n:::\n\n## S\n\n:::example[E]\na step\n:::'),
		]);
		expect(rep.modules).toBe(1);
		expect(rep.issues).toEqual([]);
	});

	it('flags a missing hero, a missing section body, and a section with no figure or example', () => {
		const rep = analyzeCoverage([sectionsDoc('## S\n\nprose only, no figure or example')]);
		const kinds = rep.issues.map((i) => i.kind);
		expect(kinds).toContain('no-hero');
		expect(kinds).toContain('section-without-figure-or-example');
	});

	it('flags a hero outside the three-to-five sentence range', () => {
		const short = coverageIssuesFor(
			sectionsDoc(':::hero[T]\nOne. Two.\n:::\n\n## S\n\n:::example[E]\na step\n:::'),
			[],
		).map((i) => i.kind);
		expect(short).toContain('hero-too-short');
	});

	it('flags a hero block that sits below the first section', () => {
		const kinds = coverageIssuesFor(
			sectionsDoc('## S\n\n:::example[E]\na step\n:::\n\n:::hero[T]\nOne. Two. Three.\n:::'),
			[],
		).map((i) => i.kind);
		expect(kinds).toContain('hero-not-first');
	});
});

describe('the migrated module holds to the model', () => {
	const raw = readFileSync(new URL('../content/62.md', import.meta.url), 'utf8');
	const doc: ModelDoc = { path: 'content/62.md', text: raw };

	it('is on the new content model', () => {
		expect(isSectionsTemplate(raw)).toBe(true);
	});

	it('has no coverage issue, no undefined first use, and no dense sentence', () => {
		expect(analyzeCoverage([doc]).issues).toEqual([]);
		expect(analyzeInlineDefinitions([doc])).toEqual([]);
		const plain = analyzePlainLanguage([doc]);
		expect(plain.dense).toEqual([]);
		expect(plain.runs).toEqual([]);
	});

	it('renders a hero and collapsible sections', () => {
		const { body } = parseFrontmatter(raw);
		const { segments } = renderMarkdown(body);
		const { hero, sections } = splitSections(segments);
		expect(hero.some((s) => s.kind === 'html' && s.html.includes('class="hero"'))).toBe(true);
		expect(sections.length).toBeGreaterThanOrEqual(3);
		expect(sections.some((s) => s.segments.some((x) => x.kind === 'figure'))).toBe(true);
	});

	it('leaves no directive marker in the rendered prose', () => {
		const { body } = parseFrontmatter(raw);
		const { html } = renderMarkdown(body);
		// A stray closing `:::` or an unparsed block would leak the fence into the
		// prose, which is what a malformed :::figure or :::example looks like.
		expect(html).not.toContain(':::');
	});
});
