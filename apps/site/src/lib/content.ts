import { marked } from 'marked';
import { parseFrontmatter, type DocMeta } from './frontmatter';
import { define } from './glossary';

/**
 * Module deep dives live as markdown in src/content/<id>.md, named by the module
 * id in the curriculum spine, imported eagerly at build time so the site is fully
 * static. Content is authored in this repo, so it is trusted and rendered without
 * sanitizing.
 *
 * The two gated modules are the exception. Their markdown lives in src/private/,
 * outside the glob below, so it never reaches this eager import and so never lands
 * in the built HTML or any client chunk. The Worker holds that content instead and
 * serves it from /api/gated/<track>/<slug> once a session is allowed; loadGatedDoc
 * fetches it in the browser and runs it through the same pipeline as any other
 * module.
 *
 * Conventions built in for readability:
 * - `[[term]]` or `[[term|shown]]` becomes an inline popover with a plain-English
 *   definition from the glossary.
 * - `:::plain[Title]` ... `:::` becomes a plain-terms callout.
 * - `:::new[Like I'm new]` ... `:::` becomes a from-zero callout, written with a
 *   concrete analogy, shown on its own in the "Like I'm new" register.
 * - `:::quiz[Question]` ... `:::` becomes an interactive quiz: options on a line
 *   each (`+` the correct one, `-` a wrong one) and an explanation on the line
 *   after a `!`, shown once an answer is chosen. It counts as a review item.
 * - `:::figure[slug]` on its own line becomes a custom figure component, chosen by
 *   slug from `$lib/components/figures`. This is how the real, hand-drawn and
 *   interactive charts are placed in the prose.
 * - `:::click[Where the click is]` ... `:::` becomes the click-thread panel, the
 *   compact note that says where one click has reached at this layer. It is shown
 *   in every reading register, because it is the thread through the spine.
 */
const files = import.meta.glob('../content/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

const journeyFiles = import.meta.glob('../content/journeys/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

const conceptFiles = import.meta.glob('../content/journeys/*/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

const projectFiles = import.meta.glob('../content/build/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

const designFiles = import.meta.glob('../content/design/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

function escapeHtml(s: string): string {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Counter for term popover ids, so each definition target is unique on the page. */
let termIdCounter = 0;

/** Replace [[term]] and [[term|label]] with a plain-English term popover. */
function inlineTerms(text: string): string {
	return text.replace(
		/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
		(_match, key: string, label?: string) => {
			const def = define(key);
			const shown = (label ?? key).trim();
			if (!def) return escapeHtml(shown);
			const id = `term-def-${++termIdCounter}`;
			// The word reveals the definition on hover and focus through CSS. Touch
			// has neither, so the click toggles the `open` class the same rule reveals
			// on. The "Open" action opens the term's detail in the modal; a global
			// listener in the layout picks it up by its data attribute.
			const toggle =
				"const t=this.closest('.term');t.classList.toggle('open');this.setAttribute('aria-expanded',t.classList.contains('open')?'true':'false')";
			const termKey = escapeHtml(key.trim().toLowerCase());
			return `<span class="term"><button type="button" class="term-word" aria-describedby="${id}" aria-expanded="false" onclick="${toggle}">${escapeHtml(shown)}</button><span class="term-def" id="${id}" role="tooltip"><span class="term-def-text">${escapeHtml(def)}</span><button type="button" class="term-open" data-term-open="${termKey}">Open</button></span></span>`;
		},
	);
}

/** Replace :::plain[Title] ... ::: blocks with a plain-terms callout. */
function renderPlainBlocks(md: string): string {
	return md.replace(
		/:::plain(?:\[([^\]]*)\])?\n([\s\S]*?)\n:::/g,
		(_match, title: string | undefined, body: string) => {
			const inner = marked.parseInline(inlineTerms(body.trim())) as string;
			const heading = title ? `<p class="plain-title">${escapeHtml(title)}</p>` : '';
			return `\n\n<aside class="plain" role="note">${heading}${inner}</aside>\n\n`;
		},
	);
}

/** Replace :::plain-read ... ::: blocks with the whole-plain-read box. */
function renderPlainRead(md: string): string {
	return md.replace(/:::plain-read\n([\s\S]*?)\n:::/g, (_match, body: string) => {
		const inner = marked.parse(inlineTerms(body.trim())) as string;
		return `\n\n<aside class="plain-read" role="note"><p class="plain-read-title">In plain terms, the whole thing</p>${inner}</aside>\n\n`;
	});
}

/** Replace :::new[Title] ... ::: blocks with a from-zero callout. */
function renderNewBlocks(md: string): string {
	return md.replace(
		/:::new(?:\[([^\]]*)\])?\n([\s\S]*?)\n:::/g,
		(_match, title: string | undefined, body: string) => {
			const inner = marked.parseInline(inlineTerms(body.trim())) as string;
			const heading = title ? `<p class="new-title">${escapeHtml(title)}</p>` : '';
			return `\n\n<aside class="new" role="note">${heading}${inner}</aside>\n\n`;
		},
	);
}

/**
 * Replace :::click[Title] ... ::: blocks with the click-thread panel. The small
 * ring is the marker a reader learns to look for, and the panel is kept short:
 * one to three sentences saying where the click has reached at this layer.
 */
function renderClickBlocks(md: string): string {
	return md.replace(
		/:::click(?:\[([^\]]*)\])?\n([\s\S]*?)\n:::/g,
		(_match, title: string | undefined, body: string) => {
			const inner = marked.parseInline(inlineTerms(body.trim())) as string;
			const heading = escapeHtml((title ?? 'Where the click is').trim() || 'Where the click is');
			return `\n\n<aside class="click" role="note"><p class="click-title"><span class="click-mark" aria-hidden="true"></span>${heading}</p>${inner}</aside>\n\n`;
		},
	);
}

/**
 * One quiz: a question, two to four options with exactly one correct, and an
 * explanation the reader sees once an answer is chosen. Question, options and
 * explanation are rendered html, so `[[term]]` works inside any of them.
 */
export interface Quiz {
	question: string;
	options: string[];
	/** Index into options of the correct one, or -1 if the block is malformed. */
	correct: number;
	explain: string;
}

/** Parse one `:::quiz` body: `+`/`-` option lines, then a `!` explanation line. */
function parseQuiz(title: string, body: string): Quiz {
	const options: string[] = [];
	let correct = -1;
	const explain: string[] = [];
	let inExplain = false;
	for (const rawLine of body.split('\n')) {
		const line = rawLine.trim();
		if (!line) continue;
		if (inExplain) {
			explain.push(line);
		} else if (line.startsWith('!')) {
			inExplain = true;
			explain.push(line.slice(1).trim());
		} else if (line.startsWith('+')) {
			if (correct === -1) correct = options.length;
			options.push(line.slice(1).trim());
		} else if (line.startsWith('-')) {
			options.push(line.slice(1).trim());
		}
	}
	const render = (s: string) => marked.parseInline(inlineTerms(s)) as string;
	return {
		question: render(title),
		options: options.map(render),
		correct,
		explain: render(explain.join(' ').trim()),
	};
}

/** Replace :::quiz[Question] ... ::: blocks with a marker and collect the quiz. */
function extractQuizzes(md: string): { md: string; quizzes: Quiz[] } {
	const quizzes: Quiz[] = [];
	const out = md.replace(
		/:::quiz(?:\[([^\]]*)\])?\n([\s\S]*?)\n:::/g,
		(_match, title: string | undefined, body: string) => {
			const quiz = parseQuiz((title ?? '').trim(), body);
			const i = quizzes.length;
			quizzes.push(quiz);
			return `\n\n<!--quiz:${i}-->\n\n`;
		},
	);
	return { md: out, quizzes };
}

/** A run of prose html, or one quiz, split out of a rendered prose block. */
export type QuizPart = { kind: 'html'; html: string } | { kind: 'quiz'; quiz: Quiz };

/**
 * Split a rendered prose block on its `<!--quiz:N-->` markers, so a page can
 * render the prose and the quiz components in order. A block with no quiz
 * markers comes back as a single html part.
 */
export function splitQuizMarkers(html: string, quizzes: readonly Quiz[]): QuizPart[] {
	const parts: QuizPart[] = [];
	let last = 0;
	for (const match of html.matchAll(/<!--quiz:(\d+)-->/g)) {
		const before = html.slice(last, match.index);
		if (before) parts.push({ kind: 'html', html: before });
		const quiz = quizzes[Number(match[1])];
		if (quiz) parts.push({ kind: 'quiz', quiz });
		last = match.index + match[0].length;
	}
	const tail = html.slice(last);
	if (tail) parts.push({ kind: 'html', html: tail });
	return parts;
}


/** Replace :::check[Question] ... ::: blocks with a self-check disclosure. */
function renderCheckBlocks(md: string): string {
	return md.replace(
		/:::check(?:\[([^\]]*)\])?\n([\s\S]*?)\n:::/g,
		(_match, question: string | undefined, answer: string) => {
			const q = escapeHtml((question ?? 'Check yourself').trim());
			const inner = marked.parseInline(inlineTerms(answer.trim())) as string;
			return `\n\n<details class="check"><summary>${q}</summary><div class="check-body">${inner}</div></details>\n\n`;
		},
	);
}

/** A run of rendered prose, or a slot for a custom figure. */
export type Segment = { kind: 'html'; html: string } | { kind: 'figure'; slug: string };

/** A section heading, for the on-this-page outline. */
export interface Heading {
	id: string;
	text: string;
	depth: 2 | 3;
}

function slugify(text: string): string {
	const base = text
		.replace(/<[^>]+>/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 60);
	return base || 'section';
}

/** Decode the handful of entities marked emits, for heading text and slugs. */
function decodeEntities(text: string): string {
	return text
		.replace(/&#39;|&#x27;/g, "'")
		.replace(/&quot;|&#34;/g, '"')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&');
}

/** Give every h2 and h3 an id and collect them, so the page can show an outline. */
function indexHeadings(html: string): { html: string; headings: Heading[] } {
	const headings: Heading[] = [];
	const seen = new Map<string, number>();
	const out = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_match, d: string, inner: string) => {
		const text = decodeEntities(inner.replace(/<[^>]+>/g, '')).trim();
		let id = slugify(text);
		const n = seen.get(id) ?? 0;
		seen.set(id, n + 1);
		if (n > 0) id = `${id}-${n}`;
		headings.push({ id, text, depth: Number(d) as 2 | 3 });
		return `<h${d} id="${id}">${inner}</h${d}>`;
	});
	return { html: out, headings };
}

/** Split rendered html on the `<!--figure:slug-->` markers into ordered segments. */
function splitFigures(html: string): Segment[] {
	const parts = html.split(/<!--figure:([a-z0-9-]+)-->/);
	const segments: Segment[] = [];
	for (let i = 0; i < parts.length; i++) {
		const part = parts[i] ?? '';
		if (i % 2 === 0) {
			if (part.trim()) segments.push({ kind: 'html', html: part });
		} else {
			segments.push({ kind: 'figure', slug: part });
		}
	}
	return segments;
}

function rawFor(id: string): string | null {
	const entry = Object.entries(files).find(([path]) => path.endsWith(`/${id}.md`));
	return entry ? entry[1] : null;
}

export interface Doc {
	meta: DocMeta;
	/** The whole rendered body, figures included as their marker comments. */
	html: string;
	/** The body split into prose runs and figure slots, in order. */
	segments: Segment[];
	/** Section headings, for the on-this-page outline. */
	headings: Heading[];
	/** The quizzes in the body, in document order, keyed by their marker index. */
	quizzes: Quiz[];
}

/** Render a markdown body to html plus ordered segments, applying every convention. */
export function renderMarkdown(body: string): {
	html: string;
	segments: Segment[];
	headings: Heading[];
	quizzes: Quiz[];
} {
	const withMarkers = body.replace(/^:::\s*figure\[([a-z0-9-]+)\]\s*$/gm, '<!--figure:$1-->');
	const { md: withQuizzes, quizzes } = extractQuizzes(withMarkers);
	const withBlocks = renderClickBlocks(renderCheckBlocks(renderPlainRead(renderNewBlocks(withQuizzes))));
	const rendered = marked.parse(inlineTerms(renderPlainBlocks(withBlocks)), {
		async: false,
	}) as string;
	const { html, headings } = indexHeadings(rendered);
	return { html, segments: splitFigures(html), headings, quizzes };
}

/** Parse and render a module's content, or null when it has none yet. */
export function loadDoc(id: string): Doc | null {
	const raw = rawFor(id);
	if (raw == null) return null;
	const { meta, body } = parseFrontmatter(raw);
	const { html, segments, headings, quizzes } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes };
}

/** Whether a module has authored content. */
export function hasContent(id: string): boolean {
	return rawFor(id) != null;
}

/**
 * Fetch a gated module's markdown from the Worker and render it, for a reader
 * the session allows. The content is not in the client bundle, so this is the
 * only way the page gets it; a non-ok response (no session, or not allowed)
 * yields null and the page shows the sign-in screen instead (see the Gate).
 */
export async function loadGatedDoc(trackSlug: string, moduleSlug: string): Promise<Doc | null> {
	const res = await fetch(`/api/gated/${trackSlug}/${moduleSlug}`, {
		headers: { accept: 'text/markdown' },
	});
	if (!res.ok) return null;
	const raw = await res.text();
	const { meta, body } = parseFrontmatter(raw);
	const { html, segments, headings, quizzes } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes };
}

/** Parse and render a journey's content, or null when it has none yet. */
export function loadJourney(slug: string): Doc | null {
	const entry = Object.entries(journeyFiles).find(([path]) => path.endsWith(`/${slug}.md`));
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments, headings, quizzes } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes };
}

/** Parse and render a journey concept drill-down, or null when it has none yet. */
export function loadJourneyConcept(journey: string, concept: string): Doc | null {
	const entry = Object.entries(conceptFiles).find(([path]) =>
		path.endsWith(`/${journey}/${concept}.md`),
	);
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments, headings, quizzes } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes };
}

/** Parse and render a guided project, or null when it has none yet. */
export function loadProject(slug: string): Doc | null {
	const entry = Object.entries(projectFiles).find(([path]) => path.endsWith(`/${slug}.md`));
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments, headings, quizzes } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes };
}

/** Parse and render a system design, or null when it has none yet. */
export function loadDesign(slug: string): Doc | null {
	const entry = Object.entries(designFiles).find(([path]) => path.endsWith(`/${slug}.md`));
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments, headings, quizzes } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes };
}

/** One spine panel: an `## ` section of a design, rendered on its own. */
export interface DesignPanel {
	id: string;
	title: string;
	html: string;
	segments: Segment[];
	headings: Heading[];
}

/**
 * Split a design's markdown body into spine panels on its `## ` headings, and
 * render each panel on its own. The template lays the panels out one idea at a
 * time, so a panel boundary is a real section, not a styling choice. Text before
 * the first heading becomes a titleless intro panel.
 *
 * The split skips `## ` lines inside a fenced code block, so an example that
 * shows a heading is not mistaken for a section boundary. Each panel heading
 * gets an id by the same rules as the outline (slugified, de-duplicated), so a
 * deep link like `#requirements` still lands.
 */
export function renderPanels(body: string): DesignPanel[] {
	const raw: { title: string; md: string }[] = [];
	let title = '';
	let buf: string[] = [];
	let fenced = false;
	const flush = () => {
		raw.push({ title, md: buf.join('\n').trim() });
		buf = [];
	};
	for (const line of body.split('\n')) {
		if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
		const m = fenced ? null : /^##\s+(.+?)\s*$/.exec(line);
		if (m) {
			flush();
			title = m[1]!.trim();
		} else {
			buf.push(line);
		}
	}
	flush();

	const seen = new Map<string, number>();
	const panels: DesignPanel[] = [];
	for (const entry of raw) {
		if (!entry.md && !entry.title) continue;
		const { html, segments, headings } = renderMarkdown(entry.md);
		let id = slugify(entry.title);
		const n = seen.get(id) ?? 0;
		seen.set(id, n + 1);
		if (n > 0) id = `${id}-${n}`;
		panels.push({ id, title: entry.title, html, segments, headings });
	}
	return panels;
}

/** The rendered spine panels for a design, or null when it has none yet. */
export function loadDesignPanels(slug: string): DesignPanel[] | null {
	const entry = Object.entries(designFiles).find(([path]) => path.endsWith(`/${slug}.md`));
	if (!entry) return null;
	const { body } = parseFrontmatter(entry[1]);
	return renderPanels(body);
}
