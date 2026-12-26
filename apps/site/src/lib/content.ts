import { parseFrontmatter } from './frontmatter';
import { renderMarkdown, type Doc } from './render';

/**
 * Module deep dives live as markdown in src/content/<id>.md, named by the module
 * id in the curriculum spine. Each glob below is lazy (no `eager`), so every file
 * becomes its own chunk and a loader fetches only the one document it was asked
 * for. A module, journey, concept or project page therefore pulls its own body on
 * its own, not the whole corpus. Content is authored in this repo, so it is
 * trusted and rendered without sanitizing.
 *
 * The pages are prerendered, so the loader runs on the server at build and the
 * rendered body is already in the built HTML. In the browser it runs again on
 * hydration and on a client-side navigation from one document to another.
 *
 * The private modules are the exception. Their markdown lives in src/private/,
 * outside every glob below, so it never reaches these imports and so never lands
 * in the built HTML or any client chunk. The Worker holds that content instead and
 * serves it from /api/gated/<track>/<slug> once a session meets the page's tier;
 * loadGatedDoc fetches it in the browser and runs it through the same pipeline as
 * any other module. The whole runtime track is private (admin only), not only the
 * two pages that were gated before it.
 *
 * The markdown pipeline itself lives in render.ts, with no content glob, so a page
 * that shows one document can pull it in without this module's globs. A system
 * design's body is loaded the same way, from the lazy per-design glob in design.ts.
 *
 * The conventions the pipeline applies (`[[term]]`, `:::plain`, `:::new`, `:::quiz`,
 * `:::check`, `:::figure`, `:::click`, `:::hurry`, `:::beginner`) are documented in
 * render.ts.
 */
const moduleFiles = import.meta.glob('../content/*.md', {
	query: '?raw',
	import: 'default',
}) as Record<string, () => Promise<string>>;

const journeyFiles = import.meta.glob('../content/journeys/*.md', {
	query: '?raw',
	import: 'default',
}) as Record<string, () => Promise<string>>;

const conceptFiles = import.meta.glob('../content/journeys/*/*.md', {
	query: '?raw',
	import: 'default',
}) as Record<string, () => Promise<string>>;

const projectFiles = import.meta.glob('../content/build/*.md', {
	query: '?raw',
	import: 'default',
}) as Record<string, () => Promise<string>>;

/** Parse and render one raw markdown document into a Doc. */
async function renderDoc(load: () => Promise<string>): Promise<Doc> {
	const { meta, body } = parseFrontmatter(await load());
	const { html, segments, headings, quizzes, hurry, beginner } = renderMarkdown(body);
	return { meta, html, segments, headings, quizzes, hurry, beginner };
}

/** Parse and render a module's content, or null when it has none yet. */
export async function loadDoc(id: string): Promise<Doc | null> {
	const load = moduleFiles[`../content/${id}.md`];
	return load ? renderDoc(load) : null;
}

/** Whether a module has authored content. */
export async function hasContent(id: string): Promise<boolean> {
	return moduleFiles[`../content/${id}.md`] != null;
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
export async function loadJourney(slug: string): Promise<Doc | null> {
	const load = journeyFiles[`../content/journeys/${slug}.md`];
	return load ? renderDoc(load) : null;
}

/** Parse and render a journey concept drill-down, or null when it has none yet. */
export async function loadJourneyConcept(journey: string, concept: string): Promise<Doc | null> {
	const load = conceptFiles[`../content/journeys/${journey}/${concept}.md`];
	return load ? renderDoc(load) : null;
}

/** Parse and render a guided project, or null when it has none yet. */
export async function loadProject(slug: string): Promise<Doc | null> {
	const load = projectFiles[`../content/build/${slug}.md`];
	return load ? renderDoc(load) : null;
}

// The pure pipeline is re-exported here so the many importers that already reach
// it through '$lib/content' (term-index, GatedProse, Quiz, ModuleArticle, tests)
// keep working without a change. The design loaders are not re-exported: a page
// that shows one design imports '$lib/design', which carries its own lazy glob.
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
