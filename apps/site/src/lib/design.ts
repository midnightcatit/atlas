import { parseFrontmatter } from './frontmatter';
import { renderMarkdown, renderPanels, type DesignPanel, type Doc } from './render';

/**
 * System design content, loaded one design at a time.
 *
 * Every design's markdown lives in src/content/design/<slug>.md. The glob below
 * is lazy (no `eager`), so each file becomes its own chunk and a page that shows
 * one design fetches only that design's body. This is what keeps the browse
 * workspace off the whole content module: it imports this file and pulls in a
 * single design, not the modules, journeys and every other design that content.ts
 * carries for the pages that need them all.
 *
 * The loaders are async to match the lazy import. A caller awaits the one design
 * it wants; nothing here reads a design it was not asked for.
 */
const designFiles = import.meta.glob('../content/design/*.md', {
	query: '?raw',
	import: 'default',
}) as Record<string, () => Promise<string>>;

function loaderFor(slug: string): (() => Promise<string>) | null {
	return designFiles[`../content/design/${slug}.md`] ?? null;
}

/** Parse and render a system design, or null when it has none yet. */
export async function loadDesign(slug: string): Promise<Doc | null> {
	const load = loaderFor(slug);
	if (!load) return null;
	const { meta, body } = parseFrontmatter(await load());
	const { html, segments, headings, quizzes, hurry, beginner } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes, hurry, beginner };
}

/** The rendered spine panels for a design, or null when it has none yet. */
export async function loadDesignPanels(slug: string): Promise<DesignPanel[] | null> {
	const load = loaderFor(slug);
	if (!load) return null;
	const { body } = parseFrontmatter(await load());
	return renderPanels(body);
}

export type { DesignPanel };
