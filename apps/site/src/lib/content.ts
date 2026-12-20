import { parseFrontmatter } from './frontmatter';
import { renderMarkdown, type Doc } from './render';

/**
 * Module deep dives live as markdown in src/content/<id>.md, named by the module
 * id in the curriculum spine, imported eagerly at build time so the site is fully
 * static. Content is authored in this repo, so it is trusted and rendered without
 * sanitizing.
 *
 * The private modules are the exception. Their markdown lives in src/private/,
 * outside the glob below, so it never reaches this eager import and so never lands
 * in the built HTML or any client chunk. The Worker holds that content instead and
 * serves it from /api/gated/<track>/<slug> once a session meets the page's tier;
 * loadGatedDoc fetches it in the browser and runs it through the same pipeline as
 * any other module. The whole runtime track is private (admin only), not only the
 * two pages that were gated before it.
 *
 * The markdown pipeline itself lives in render.ts, with no content glob, so a page
 * that shows one document can pull it in without this module's globs. A system
 * design's body is loaded on its own instead, from the lazy per-design glob in
 * design.ts, so the browse workspace never carries every design.
 *
 * The conventions the pipeline applies (`[[term]]`, `:::plain`, `:::new`, `:::quiz`,
 * `:::check`, `:::figure`, `:::click`, `:::hurry`, `:::beginner`) are documented in
 * render.ts.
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

function rawFor(id: string): string | null {
	const entry = Object.entries(files).find(([path]) => path.endsWith(`/${id}.md`));
	return entry ? entry[1] : null;
}

/** Parse and render a module's content, or null when it has none yet. */
export function loadDoc(id: string): Doc | null {
	const raw = rawFor(id);
	if (raw == null) return null;
	const { meta, body } = parseFrontmatter(raw);
	const { html, segments, headings, quizzes, hurry, beginner } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes, hurry, beginner };
}

/** Whether a module has authored content. */
export function hasContent(id: string): boolean {
	return rawFor(id) != null;
}

/**
 * Fetch a private module's markdown from the Worker and render it, for a reader
 * whose session meets the page's tier. The content is not in the client bundle, so
 * this is the only way the page gets it; a non-ok response (no session, or the
 * wrong tier) yields null and the page shows the refusal instead (see the Gate).
 */
export async function loadGatedDoc(trackSlug: string, moduleSlug: string): Promise<Doc | null> {
	const res = await fetch(`/api/gated/${trackSlug}/${moduleSlug}`, {
		headers: { accept: 'text/markdown' },
	});
	if (!res.ok) return null;
	const raw = await res.text();
	const { meta, body } = parseFrontmatter(raw);
	const { html, segments, headings, quizzes, hurry, beginner } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes, hurry, beginner };
}

/** Parse and render a journey's content, or null when it has none yet. */
export function loadJourney(slug: string): Doc | null {
	const entry = Object.entries(journeyFiles).find(([path]) => path.endsWith(`/${slug}.md`));
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments, headings, quizzes, hurry, beginner } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes, hurry, beginner };
}

/** Parse and render a journey concept drill-down, or null when it has none yet. */
export function loadJourneyConcept(journey: string, concept: string): Doc | null {
	const entry = Object.entries(conceptFiles).find(([path]) =>
		path.endsWith(`/${journey}/${concept}.md`),
	);
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments, headings, quizzes, hurry, beginner } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes, hurry, beginner };
}

/** Parse and render a guided project, or null when it has none yet. */
export function loadProject(slug: string): Doc | null {
	const entry = Object.entries(projectFiles).find(([path]) => path.endsWith(`/${slug}.md`));
	if (!entry) return null;
	const { meta, body } = parseFrontmatter(entry[1]);
	const { html, segments, headings, quizzes, hurry, beginner } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes, hurry, beginner };
}

// The pure pipeline is re-exported here so the many importers that already reach
// it through '$lib/content' (term-index, GatedProse, Quiz, ModuleArticle, tests)
// keep working without a change. The design loaders are not re-exported: a page
// that shows one design imports '$lib/design' so it never pulls these globs.
export {
	renderMarkdown,
	renderPanels,
	splitQuizMarkers,
	registerReadHtml,
	registerReadSegments,
	type Quiz,
	type QuizPart,
	type Segment,
	type Heading,
	type Doc,
	type RegisterRead,
	type DesignPanel,
} from './render';
