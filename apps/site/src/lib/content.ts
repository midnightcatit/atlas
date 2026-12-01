import { marked } from 'marked';
import { parseFrontmatter, type DocMeta } from './frontmatter';

/**
 * Module deep dives live as markdown in src/content/<id>.md, named by the module
 * id in the curriculum spine, imported eagerly at build time so the site is fully
 * static. Content is authored in this repo, so it is trusted and rendered without
 * sanitizing. Fenced `mermaid` blocks become `<div class="mermaid">` for the
 * client to draw, everything else is a normal code block.
 */
const files = import.meta.glob('../content/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

function escapeHtml(s: string): string {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
	return { meta, html: marked.parse(body, { async: false }) as string };
}

/** Whether a module has authored content. */
export function hasContent(id: string): boolean {
	return rawFor(id) != null;
}
