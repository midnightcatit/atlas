import { marked } from 'marked';
import { parseFrontmatter, type DocMeta } from './frontmatter';
import { define } from './glossary';

/**
 * Module deep dives live as markdown in src/content/<id>.md, named by the module
 * id in the curriculum spine, imported eagerly at build time so the site is fully
 * static. Content is authored in this repo, so it is trusted and rendered without
 * sanitizing.
 *
 * Two conveniences are built in for readability:
 * - `[[term]]` or `[[term|shown]]` becomes an inline popover with a plain-English
 *   definition from the glossary.
 * - `:::plain[Title]` ... `:::` becomes a plain-terms callout.
 * Fenced `mermaid` blocks become `<div class="mermaid">` for the client to draw.
 */
const files = import.meta.glob('../content/*.md', {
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

marked.use({
	gfm: true,
	breaks: false,
	renderer: {
		code({ text, lang }) {
			if (lang === 'mermaid') return `<div class="mermaid">${escapeHtml(text)}</div>`;
			const cls = lang ? ` class="language-${lang}"` : '';
			return `<pre><code${cls}>${escapeHtml(text)}</code></pre>`;
		},
	},
});

function rawFor(id: string): string | null {
	const entry = Object.entries(files).find(([path]) => path.endsWith(`/${id}.md`));
	return entry ? entry[1] : null;
}

export interface Doc {
	meta: DocMeta;
	html: string;
}

/** Parse and render a module's content, or null when it has none yet. */
export function loadDoc(id: string): Doc | null {
	const raw = rawFor(id);
	if (raw == null) return null;
	const { meta, body } = parseFrontmatter(raw);
	const html = marked.parse(inlineTerms(renderPlainBlocks(body)), { async: false }) as string;
	return { meta, html };
}

/** Whether a module has authored content. */
export function hasContent(id: string): boolean {
	return rawFor(id) != null;
}
