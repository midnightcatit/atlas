import { marked } from 'marked';
import { parseFrontmatter, type DocMeta } from './frontmatter';
import { define } from './glossary';

/**
 * Module deep dives live as markdown in src/content/<id>.md, named by the module
 * id in the curriculum spine, imported eagerly at build time so the site is fully
 * static. Content is authored in this repo, so it is trusted and rendered without
 * sanitizing.
 *
 * Conventions built in for readability:
 * - `[[term]]` or `[[term|shown]]` becomes an inline popover with a plain-English
 *   definition from the glossary.
 * - `:::plain[Title]` ... `:::` becomes a plain-terms callout.
 * - `:::figure[slug]` on its own line becomes a custom figure component, chosen by
 *   slug from `$lib/components/figures`. This is how the real, hand-drawn and
 *   interactive charts are placed in the prose.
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

/** Replace [[term]] and [[term|label]] with a plain-English term popover. */
function inlineTerms(text: string): string {
	return text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_match, key: string, label?: string) => {
		const def = define(key);
		const shown = (label ?? key).trim();
		if (!def) return escapeHtml(shown);
		return `<button type="button" class="term">${escapeHtml(shown)}<span class="term-def" role="tooltip">${escapeHtml(def)}</span></button>`;
	});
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
}

/** Render a markdown body to html plus ordered segments, applying every convention. */
export function renderMarkdown(body: string): { html: string; segments: Segment[] } {
	const withMarkers = body.replace(/^:::\s*figure\[([a-z0-9-]+)\]\s*$/gm, '<!--figure:$1-->');
	const withBlocks = renderCheckBlocks(renderPlainRead(withMarkers));
	const html = marked.parse(inlineTerms(renderPlainBlocks(withBlocks)), { async: false }) as string;
	return { html, segments: splitFigures(html) };
}

/** Parse and render a module's content, or null when it has none yet. */
export function loadDoc(id: string): Doc | null {
	const raw = rawFor(id);
	if (raw == null) return null;
	const { meta, body } = parseFrontmatter(raw);
	const { html, segments } = renderMarkdown(body);
	return { meta, html, segments };
}

/** Whether a module has authored content. */
export function hasContent(id: string): boolean {
	return rawFor(id) != null;
}

/** Parse and render a journey's content, or null when it has none yet. */
export function loadJourney(slug: string): Doc | null {
	const entry = Object.entries(journeyFiles).find(([path]) => path.endsWith(`/${slug}.md`));
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments } = renderMarkdown(body);
	return { meta, html, segments };
}

/** Parse and render a journey concept drill-down, or null when it has none yet. */
export function loadJourneyConcept(journey: string, concept: string): Doc | null {
	const entry = Object.entries(conceptFiles).find(([path]) =>
		path.endsWith(`/${journey}/${concept}.md`),
	);
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments } = renderMarkdown(body);
	return { meta, html, segments };
}

/** Parse and render a guided project, or null when it has none yet. */
export function loadProject(slug: string): Doc | null {
	const entry = Object.entries(projectFiles).find(([path]) => path.endsWith(`/${slug}.md`));
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments } = renderMarkdown(body);
	return { meta, html, segments };
}

/** Parse and render a system design, or null when it has none yet. */
export function loadDesign(slug: string): Doc | null {
	const entry = Object.entries(designFiles).find(([path]) => path.endsWith(`/${slug}.md`));
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments } = renderMarkdown(body);
	return { meta, html, segments };
}
