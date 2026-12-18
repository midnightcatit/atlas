import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { allModules, designs, journeys } from '@m2m/curriculum';
import { hasContent, loadDesign, loadDoc, loadGatedDoc, loadJourney, renderMarkdown, type Quiz } from './content';
import { buildReviewIndex } from './review-index';
import { parseFrontmatter } from './frontmatter';
import { isGatedPath } from './gated';

describe('module content', () => {
	it('gives every built module that is open on the site content that matches the spine', () => {
		for (const m of allModules) {
			if (m.status !== 'built') continue;
			// A gated module has no client content on purpose; its markdown lives in
			// src/private and is served by the Worker. The next test covers those.
			if (isGatedPath(`/${m.track.slug}/${m.slug}`)) continue;
			const doc = loadDoc(m.id);
			expect(doc, `module ${m.id} is built but has no content`).not.toBeNull();
			expect(doc!.meta.status).toBe('built');
			expect(doc!.meta.last_reviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(doc!.meta.references?.length ?? 0).toBeGreaterThan(0);
			expect(hasContent(m.id)).toBe(true);
		}
	});

	it('keeps each gated module out of the client glob, with valid content held aside', () => {
		for (const m of allModules) {
			if (!isGatedPath(`/${m.track.slug}/${m.slug}`)) continue;
			expect(m.status).toBe('built');
			// The content is not in the eager glob, so the client can never render it.
			expect(loadDoc(m.id), `module ${m.id} is gated but leaked into the client glob`).toBeNull();
			expect(hasContent(m.id)).toBe(false);
			// It still exists, valid, in the private directory the Worker bundles.
			const raw = readFileSync(new URL(`../private/${m.id}.md`, import.meta.url), 'utf8');
			const { meta } = parseFrontmatter(raw);
			expect(meta.status).toBe('built');
			expect(meta.last_reviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(meta.references?.length ?? 0).toBeGreaterThan(0);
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

	it('turns :::new blocks into a from-zero callout', () => {
		const { html } = renderMarkdown(
			':::new[Like I am new]\nA latch is a light switch that stays where you leave it.\n:::',
		);
		expect(html).toContain('<aside class="new"');
		expect(html).toContain('class="new-title"');
		expect(html).toContain('light switch');
	});

	it('turns :::quiz blocks into a quiz with one correct option and an explanation', () => {
		const { quizzes } = renderMarkdown(
			':::quiz[What is a latch?]\n+ A cell that keeps one bit\n- A kind of clock\n! It holds a value until it is changed.\n:::',
		);
		expect(quizzes).toHaveLength(1);
		expect(quizzes[0]!.correct).toBe(0);
		expect(quizzes[0]!.options).toHaveLength(2);
		expect(quizzes[0]!.explain).toContain('holds a value');
	});
});

describe('teaching mechanics guards', () => {
	it('names a real, different module in every requires entry', () => {
		const ids = new Set(allModules.map((m) => m.id));
		for (const m of allModules) {
			for (const id of m.requires ?? []) {
				expect(ids.has(id), `module ${m.id} requires unknown module ${id}`).toBe(true);
				expect(id, `module ${m.id} requires itself`).not.toBe(m.id);
			}
		}
	});

	it('every quiz has exactly one correct option, an explanation, and non-empty options', () => {
		const quizzes: { where: string; quiz: Quiz }[] = [];
		const collect = (where: string, doc: { quizzes: Quiz[] } | null) => {
			if (!doc) return;
			for (const quiz of doc.quizzes) quizzes.push({ where, quiz });
		};
		for (const m of allModules) {
			if (isGatedPath(`/${m.track.slug}/${m.slug}`)) continue;
			collect(`module ${m.id}`, loadDoc(m.id));
		}
		for (const j of journeys) collect(`journey ${j.slug}`, loadJourney(j.slug));
		for (const d of designs) collect(`design ${d.slug}`, loadDesign(d.slug));

		expect(quizzes.length, 'no quizzes found to guard').toBeGreaterThan(0);
		for (const { where, quiz } of quizzes) {
			expect(quiz.options.length, `${where}: a quiz needs two to four options`).toBeGreaterThanOrEqual(2);
			expect(quiz.options.length, `${where}: a quiz needs two to four options`).toBeLessThanOrEqual(4);
			expect(quiz.options.every((o) => o.trim().length > 0), `${where}: a quiz option is empty`).toBe(true);
			const correct = quiz.options.filter((_, i) => i === quiz.correct);
			expect(correct.length, `${where}: a quiz needs exactly one correct option`).toBe(1);
			expect(quiz.explain.trim().length, `${where}: a quiz needs an explanation`).toBeGreaterThan(0);
		}
	});

	it('counts a quiz as a review item the same way a check is', () => {
		const doc = loadDoc('02');
		expect(doc?.quizzes.length ?? 0).toBeGreaterThan(0);
		const question = doc!.quizzes[0]!.question;
		const index = buildReviewIndex(allModules);
		const item = index.find((it) => it.question === question);
		expect(item, 'the quiz question is missing from the review index').toBeTruthy();
		expect(item!.answer.trim().length).toBeGreaterThan(0);
	});
});

describe('loadGatedDoc', () => {
	const raw = readFileSync(new URL('../private/71.md', import.meta.url), 'utf8');

	function stubFetch(response: Response) {
		const original = globalThis.fetch;
		const mock = vi.fn(async () => response);
		globalThis.fetch = mock as unknown as typeof fetch;
		return { mock, restore: () => (globalThis.fetch = original) };
	}

	it('fetches the gated module from the Worker route and renders it', async () => {
		const { mock, restore } = stubFetch(
			new Response(raw, { status: 200, headers: { 'content-type': 'text/markdown' } }),
		);
		try {
			const doc = await loadGatedDoc('runtime', 'interview-drill');
			expect(mock).toHaveBeenCalledWith('/api/gated/runtime/interview-drill', expect.anything());
			expect(doc).not.toBeNull();
			expect(doc!.meta.status).toBe('built');
			expect(doc!.segments.length).toBeGreaterThan(0);
			expect(doc!.html).toContain('PJRT');
		} finally {
			restore();
		}
	});

	it('returns null when the Worker refuses the content', async () => {
		const { restore } = stubFetch(new Response('{"error":"forbidden"}', { status: 403 }));
		try {
			expect(await loadGatedDoc('runtime', 'interview-drill')).toBeNull();
		} finally {
			restore();
		}
	});
});
