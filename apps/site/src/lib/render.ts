import { marked } from 'marked';
import { define } from './glossary';
import type { DocMeta } from './frontmatter';

/**
 * The pure markdown pipeline: it turns one markdown body into rendered html, and
 * splits it into the ordered segments and headings a page lays out. It holds no
 * content glob and imports none, so a page that shows a single document can pull
 * it in without pulling the whole content module. The loaders that read files and
 * feed them here live in content.ts (modules, journeys, projects) and design.ts
 * (designs), each with only the glob it needs.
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
 * - `:::check[Question]` ... `:::` becomes a self-check disclosure: the question
 *   is the summary and the body is the answer, revealed on click. It counts as a
 *   review item.
 * - `:::figure[slug]` on its own line becomes a custom figure component, chosen by
 *   slug from `$lib/components/figures`. This is how the real, hand-drawn and
 *   interactive charts are placed in the prose.
 * - `:::click[Where the click is]` ... `:::` becomes the click-thread panel, the
 *   compact note that says where one click has reached at this layer.
 * - `:::hurry[In a hurry]` ... `:::` becomes the in-a-hurry register: a complete
 *   summary of the whole document, about 150 to 250 words, pulled out of the full
 *   read so the register can show it on its own.
 * - `:::beginner[Like I'm new]` ... `:::` becomes the from-zero register: a
 *   complete plain walkthrough, about 200 to 350 words, on one thread of reasoning.
 *
 * On the new content model (a module with `template: sections` in its front
 * matter), two more blocks carry the template and `splitSections` shapes the
 * page into collapsible nested sections (see docs/content-model.md):
 * - `:::hero[Title]` ... `:::` becomes the hero summary at the top: three to five
 *   sentences that orient the reader before the first section.
 * - `:::example[Title]` ... `:::` becomes a worked example, the section's
 *   alternative to a figure, rendered as its own callout.
 */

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
		const inner = marked.parseInline(inlineTerms(body.trim())) as string;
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
 * A block-level callout shared by `:::hero` and `:::example`. Unlike `:::plain`
 * (a single inline sentence), both carry block prose or a small list, so they
 * parse as blocks and their paragraphs and lists survive.
 */
function renderCallout(kind: 'hero' | 'example', title: string | undefined, body: string): string {
	const inner = marked.parse(inlineTerms(body.trim())) as string;
	const heading = title ? `<p class="${kind}-title">${escapeHtml(title)}</p>` : '';
	return `\n\n<aside class="${kind}" role="note">${heading}${inner}</aside>\n\n`;
}

/**
 * The hero summary of a module on the new content model: three to five sentences
 * that orient the reader before the first section. It sits at the top of the body,
 * above the first `## `, and becomes the hero region the page renders on its own.
 */
function renderHeroBlocks(md: string): string {
	return md.replace(
		/:::hero(?:\[([^\]]*)\])?\n([\s\S]*?)\n:::/g,
		(_match, title: string | undefined, body: string) => renderCallout('hero', title, body),
	);
}

/**
 * A worked example, the section's alternative to an interactive figure: a small
 * step-by-step or an instance worked in full. It renders as an example callout and
 * is what the coverage guard counts when a section carries no `:::figure`.
 */
function renderExampleBlocks(md: string): string {
	return md.replace(
		/:::example(?:\[([^\]]*)\])?\n([\s\S]*?)\n:::/g,
		(_match, title: string | undefined, body: string) => renderCallout('example', title, body),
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
 * The complete register reads. Each is a whole, self-contained read of the
 * document, written for its register, not a filtered subset of the deep dive.
 *
 * - `:::hurry[In a hurry]` ... `:::` is the in-a-hurry read: a complete summary of
 *   the whole document, about 150 to 250 words, that a reader can read on its own.
 * - `:::beginner[Like I'm new]` ... `:::` is the from-zero read: a complete plain
 *   walkthrough, about 200 to 350 words, on one thread of reasoning.
 *
 * Both allow `[[term]]`. A document carries at most one of each (the first wins),
 * and both are pulled out of the body, so the full read is unchanged and the block
 * never appears in the outline. A register with no block falls back to the full
 * read (see the pages); these are the authored reads for the registers that have
 * one.
 */
export interface RegisterRead {
	/** The ordered content of one register: the authored block, then the figures,
	 *  then the click panel, so a reader gets a complete read of the document. */
	segments: Segment[];
}

/** Render one register block: block-level so its paragraphs survive, with terms. */
function renderRegisterBlock(
	kind: 'hurry' | 'beginner',
	title: string | undefined,
	body: string,
): string {
	const inner = marked.parse(inlineTerms(body.trim())) as string;
	const heading = title ? `<p class="${kind}-title">${escapeHtml(title)}</p>` : '';
	return `\n\n<aside class="${kind}" role="note">${heading}${inner}</aside>\n\n`;
}

/** Strip the register aside and its title from the block html, keeping the prose. */
function unwrapRegisterBlock(html: string): string {
	return html
		.replace(/^\s*<aside\b[^>]*>/, '')
		.replace(/<\/aside>\s*$/, '')
		.replace(/^\s*<p class="(?:hurry|beginner)-title">[\s\S]*?<\/p>\s*/, '')
		.trim();
}

/**
 * The segments of one register read, for a caller that renders them itself (a
 * hint modal, say). The first run is the register block, wrapped in its own
 * aside with a title; unlike a page, which renders that wrapper as it stands,
 * this unwraps it and drops the title, because the caller supplies its own
 * label. The figures and the click panel are kept, so a `:::figure[slug]` inside
 * the read draws its component as it does on the page. Returns no segments for
 * no read.
 */
export function registerReadSegments(read: RegisterRead | null): Segment[] {
	if (!read) return [];
	const out: Segment[] = [];
	let first = true;
	for (const seg of read.segments) {
		if (seg.kind === 'figure') {
			out.push(seg);
			continue;
		}
		if (first) {
			first = false;
			const inner = unwrapRegisterBlock(seg.html);
			if (inner) out.push({ kind: 'html', html: inner });
		} else {
			out.push(seg);
		}
	}
	return out;
}

/**
 * The html of one register read, for a caller that only has the html string and
 * no figure registry. The aside and its title are unwrapped and dropped, and the
 * prose and the click panel are kept, but figure slots are left out. Use
 * registerReadSegments when the figures should draw. Returns an empty string for
 * no read.
 */
export function registerReadHtml(read: RegisterRead | null): string {
	return registerReadSegments(read)
		.filter((s): s is { kind: 'html'; html: string } => s.kind === 'html')
		.map((s) => s.html)
		.join('\n')
		.trim();
}

export interface RegisterBlocks {
	/** The body with both register blocks removed. */
	md: string;
	/** The rendered in-a-hurry read, or null when the body has none. */
	hurry: string | null;
	/** The rendered from-zero read, or null when the body has none. */
	beginner: string | null;
}

/** Pull the `:::hurry` and `:::beginner` blocks out of a body, rendered. */
export function extractRegisterBlocks(md: string): RegisterBlocks {
	const found: { hurry: string | null; beginner: string | null } = {
		hurry: null,
		beginner: null,
	};
	const strip = (kind: 'hurry' | 'beginner') => {
		return (_match: string, title: string | undefined, body: string) => {
			if (found[kind] == null) found[kind] = renderRegisterBlock(kind, title, body);
			return '';
		};
	};
	const out = md
		.replace(/:::hurry(?:\[([^\]]*)\])?\n([\s\S]*?)\n:::/g, strip('hurry'))
		.replace(/:::beginner(?:\[([^\]]*)\])?\n([\s\S]*?)\n:::/g, strip('beginner'));
	return { md: out, hurry: found.hurry, beginner: found.beginner };
}

/** Collect every rendered click panel, in order, as one html run. */
function collectClickPanels(html: string): string {
	return (html.match(/<aside class="click"[^>]*>[\s\S]*?<\/aside>/g) ?? []).join('\n');
}

/** Assemble one register read: the authored block, the figures, the click panel. */
function buildRegisterRead(blockHtml: string, figures: Segment[], clickHtml: string): RegisterRead {
	const segments: Segment[] = [{ kind: 'html', html: blockHtml }, ...figures];
	if (clickHtml.trim()) segments.push({ kind: 'html', html: clickHtml });
	return { segments };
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

/** One section of a module on the new content model: an `## ` chapter, or an
 *  `### ` subsection nested inside one. The heading line is pulled out into
 *  `title` and `titleHtml`, and the id is the same one the outline deep-links to. */
export interface Section {
	id: string;
	title: string;
	titleHtml: string;
	depth: 2 | 3;
	/** The section's own prose and figures, the heading line removed. */
	segments: Segment[];
	/** `### ` subsections, in order; empty for a depth-3 section. */
	children: Section[];
}

/**
 * Split a rendered module's ordered segments into the hero region (everything
 * before the first `## `) and its nested sections. An `## ` opens a top-level
 * section, an `### ` opens a subsection inside the current one, and prose or a
 * figure between headings belongs to whatever section is open (or to the hero).
 *
 * It works on the segments the page already has (both the prerendered `loadDoc`
 * and the gated fetch produce them), so the page needs no new field from the
 * content loader. The heading markup is stripped from the segments, so the page
 * can render the title itself and keep the heading id on a collapsible element.
 */
export function splitSections(segments: Segment[]): { hero: Segment[]; sections: Section[] } {
	const hero: Segment[] = [];
	const sections: Section[] = [];
	let current2: Section | null = null;
	let current3: Section | null = null;
	const sink = (): Segment[] => current3?.segments ?? current2?.segments ?? hero;

	const heading = /<h([23]) id="([^"]*)">([\s\S]*?)<\/h\1>/g;
	for (const seg of segments) {
		if (seg.kind === 'figure') {
			sink().push(seg);
			continue;
		}
		let last = 0;
		for (const m of seg.html.matchAll(heading)) {
			const before = seg.html.slice(last, m.index);
			if (before.trim()) sink().push({ kind: 'html', html: before });
			const depth = Number(m[1]) === 3 ? 3 : 2;
			const id = m[2] ?? '';
			const titleHtml = m[3] ?? '';
			const title = decodeEntities(titleHtml.replace(/<[^>]+>/g, '')).trim();
			const section: Section = { id, title, titleHtml, depth, segments: [], children: [] };
			if (depth === 2) {
				sections.push(section);
				current2 = section;
				current3 = null;
			} else if (current2) {
				current2.children.push(section);
				current3 = section;
			} else {
				sections.push(section);
				current3 = section;
			}
			last = m.index + m[0].length;
		}
		const tail = seg.html.slice(last);
		if (tail.trim()) sink().push({ kind: 'html', html: tail });
	}
	return { hero, sections };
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
	/** The authored in-a-hurry read, or null when the body has no `:::hurry` block. */
	hurry: RegisterRead | null;
	/** The authored from-zero read, or null when the body has no `:::beginner` block. */
	beginner: RegisterRead | null;
}

/** Render a markdown body to html plus ordered segments, applying every convention. */
export function renderMarkdown(body: string): {
	html: string;
	segments: Segment[];
	headings: Heading[];
	quizzes: Quiz[];
	hurry: RegisterRead | null;
	beginner: RegisterRead | null;
} {
	const {
		md: registerStripped,
		hurry: hurryHtml,
		beginner: beginnerHtml,
	} = extractRegisterBlocks(body);
	const withMarkers = registerStripped.replace(
		/^:::\s*figure\[([a-z0-9-]+)\]\s*$/gm,
		'<!--figure:$1-->',
	);
	const { md: withQuizzes, quizzes } = extractQuizzes(withMarkers);
	const withBlocks = renderClickBlocks(
		renderCheckBlocks(
			renderPlainRead(renderExampleBlocks(renderHeroBlocks(renderNewBlocks(withQuizzes)))),
		),
	);
	const rendered = marked.parse(inlineTerms(renderPlainBlocks(withBlocks)), {
		async: false,
	}) as string;
	const { html, headings } = indexHeadings(rendered);
	const segments = splitFigures(html);
	const figures: Segment[] = segments.filter((s) => s.kind === 'figure');
	const clickHtml = collectClickPanels(html);
	return {
		html,
		segments,
		headings,
		quizzes,
		hurry: hurryHtml ? buildRegisterRead(hurryHtml, figures, clickHtml) : null,
		beginner: beginnerHtml ? buildRegisterRead(beginnerHtml, figures, clickHtml) : null,
	};
}

/** One spine panel: an `## ` section of a design, rendered on its own. */
export interface DesignPanel {
	id: string;
	title: string;
	html: string;
	segments: Segment[];
	headings: Heading[];
	/** The quizzes in the panel, so the page renders them in place of their markers. */
	quizzes: Quiz[];
}

/**
 * Split a markdown body into spine panels on its `## ` headings, and render each
 * panel on its own. The design template lays the panels out one idea at a time,
 * so a panel boundary is a real section, not a styling choice. Text before the
 * first heading becomes a titleless intro panel.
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
		const { html, segments, headings, quizzes } = renderMarkdown(entry.md);
		let id = slugify(entry.title);
		const n = seen.get(id) ?? 0;
		seen.set(id, n + 1);
		if (n > 0) id = `${id}-${n}`;
		panels.push({ id, title: entry.title, html, segments, headings, quizzes });
	}
	return panels;
}
