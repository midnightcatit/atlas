import { describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { allModules, designs, journeys, projects, stack } from '@m2m/curriculum';
import { hasContent, loadDoc, loadGatedDoc, loadJourney, renderMarkdown, renderPanels, type Quiz } from './content';
import { loadDesign } from './design';
import { buildReviewIndex } from './review-index';
import { parseFrontmatter } from './frontmatter';
import { isPrivatePath } from './gated';

describe('module content', () => {
	it('gives every built module that is open on the site content that matches the spine', async () => {
		for (const m of allModules) {
			if (m.status !== 'built') continue;
			// A private module has no client content on purpose; its markdown lives in
			// src/private and is served by the Worker. The next test covers those.
			if (isPrivatePath(`/${m.track.slug}/${m.slug}`)) continue;
			const doc = await loadDoc(m.id);
			expect(doc, `module ${m.id} is built but has no content`).not.toBeNull();
			expect(doc!.meta.status).toBe('built');
			expect(doc!.meta.last_reviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(doc!.meta.references?.length ?? 0).toBeGreaterThan(0);
			expect(await hasContent(m.id)).toBe(true);
		}
	});

	it('keeps each private module out of the content glob, with valid content held aside', async () => {
		for (const m of allModules) {
			if (!isPrivatePath(`/${m.track.slug}/${m.slug}`)) continue;
			expect(m.status).toBe('built');
			// The content is under src/private, outside every glob, so no loader finds it.
			expect(await loadDoc(m.id), `module ${m.id} is private but leaked into the glob`).toBeNull();
			expect(await hasContent(m.id)).toBe(false);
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

	it('turns [[term]] into a plain-English popover', async () => {
		const html = (await loadDoc('08'))?.html ?? '';
		expect(html).toContain('class="term"');
		expect(html).toContain('class="term-def"');
	});

	it('turns :::plain blocks into a plain-terms callout', async () => {
		const html = (await loadDoc('08'))?.html ?? '';
		expect(html).toContain('class="plain"');
		expect(html).toContain('In plain terms');
	});

	it('splits :::figure[slug] markers into figure segments', async () => {
		const slugs = ((await loadDoc('08'))?.segments ?? [])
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

	it('turns :::click blocks into the click-thread panel', () => {
		const { html } = renderMarkdown(
			':::click[Where the click is]\nThe click has become a request on the wire.\n:::',
		);
		expect(html).toContain('<aside class="click"');
		expect(html).toContain('class="click-title"');
		expect(html).toContain('class="click-mark"');
		expect(html).toContain('request on the wire');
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

	it('surfaces a quiz from a design panel, so the page can render it in place', () => {
		const panels = renderPanels(
			'## Check yourself\n\n:::quiz[What is a latch?]\n+ A cell that keeps one bit\n- A kind of clock\n! It holds a value until it is changed.\n:::',
		);
		const panel = panels.find((p) => p.title === 'Check yourself');
		expect(panel, 'the Check yourself panel is missing').toBeTruthy();
		expect(panel!.quizzes, 'the panel dropped its quiz').toHaveLength(1);
		expect(panel!.quizzes[0]!.correct).toBe(0);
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

	it('every quiz has exactly one correct option, an explanation, and non-empty options', async () => {
		const quizzes: { where: string; quiz: Quiz }[] = [];
		const collect = (where: string, doc: { quizzes: Quiz[] } | null) => {
			if (!doc) return;
			for (const quiz of doc.quizzes) quizzes.push({ where, quiz });
		};
		for (const m of allModules) {
			if (isPrivatePath(`/${m.track.slug}/${m.slug}`)) continue;
			collect(`module ${m.id}`, await loadDoc(m.id));
		}
		for (const j of journeys) collect(`journey ${j.slug}`, await loadJourney(j.slug));
		for (const d of designs) collect(`design ${d.slug}`, await loadDesign(d.slug));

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

	it('counts a quiz as a review item the same way a check is', async () => {
		const doc = await loadDoc('08');
		expect(doc?.quizzes.length ?? 0).toBeGreaterThan(0);
		const question = doc!.quizzes[0]!.question;
		const index = await buildReviewIndex(allModules);
		const item = index.find((it) => it.question === question);
		expect(item, 'the quiz question is missing from the review index').toBeTruthy();
		expect(item!.answer.trim().length).toBeGreaterThan(0);
	});

	it('gives every design a self-check, so the review queue can reach it', async () => {
		for (const d of designs) {
			const doc = await loadDesign(d.slug);
			expect(doc, `design ${d.slug} has no content`).not.toBeNull();
			const checks = (doc!.html.match(/<details class="check"/g) ?? []).length;
			const items = checks + doc!.quizzes.length;
			expect(items, `design ${d.slug} carries no self-check`).toBeGreaterThan(0);
		}
	});
});

describe('click thread guard', () => {
	it('gives every click panel non-empty body text, and does not require one on every module', async () => {
		let panels = 0;
		for (const m of allModules) {
			if (isPrivatePath(`/${m.track.slug}/${m.slug}`)) continue;
			const doc = await loadDoc(m.id);
			if (!doc) continue;
			const match = /<aside class="click"[\s\S]*?<\/aside>/.exec(doc.html);
			if (!match) continue;
			panels++;
			const text = match[0]
				.replace(/<[^>]+>/g, ' ')
				.replace(/Where the click is/g, ' ')
				.replace(/\s+/g, ' ')
				.trim();
			expect(text.length, `module ${m.id} has an empty click panel`).toBeGreaterThan(20);
		}
		expect(panels, 'no click panels found to guard').toBeGreaterThan(0);
	});
});

describe('module reference guard', () => {
	const ids = new Set(allModules.map((m) => m.id));

	/** Every `labs/<id>-` path written in the markdown under src/content. */
	function labRefsInContent(): { where: string; id: string }[] {
		const out: { where: string; id: string }[] = [];
		const walk = (dir: URL, prefix: string) => {
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				if (entry.isDirectory()) {
					walk(new URL(`${entry.name}/`, dir), `${prefix}${entry.name}/`);
				} else if (entry.name.endsWith('.md')) {
					const text = readFileSync(new URL(entry.name, dir), 'utf8');
					for (const match of text.matchAll(/labs\/(-?\d{2})-/g)) {
						out.push({ where: `content/${prefix}${entry.name}`, id: match[1]! });
					}
				}
			}
		};
		walk(new URL('../content/', import.meta.url), '');
		return out;
	}

	it('names a module that exists everywhere a module number is written', () => {
		const refs: { where: string; id: string }[] = [];
		for (const d of designs) for (const id of d.modules) refs.push({ where: `design ${d.slug}`, id });
		for (const p of projects) for (const id of p.modules) refs.push({ where: `project ${p.slug}`, id });
		for (const j of journeys) for (const id of j.modules) refs.push({ where: `journey ${j.slug}`, id });
		for (const rung of stack)
			for (const id of rung.modules) refs.push({ where: `stack rung ${rung.id}`, id });
		for (const m of allModules) {
			for (const id of m.requires ?? []) refs.push({ where: `requires of ${m.id}`, id });
			const labId = m.lab ? /^(\d{2})-/.exec(m.lab)?.[1] : undefined;
			if (labId) refs.push({ where: `lab field of ${m.id}`, id: labId });
		}
		refs.push(...labRefsInContent());

		expect(refs.length, 'no module references found to guard').toBeGreaterThan(0);
		for (const { where, id } of refs) {
			expect(ids.has(id), `${where} names module ${id}, which is not on the spine`).toBe(true);
		}
	});
});

describe('loadGatedDoc', () => {
	const raw = readFileSync(new URL('../private/81.md', import.meta.url), 'utf8');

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
