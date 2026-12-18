// The gated modules' markdown, bundled into the Worker at build time. The two
// files live under src/private/, outside the glob the client build imports, so
// their text never lands in the built HTML or in any client chunk. Wrangler
// loads .md as text (the "rules" entry in wrangler.jsonc), so each default
// import below is that file's contents as a string. The Worker serves the text
// from /api/gated once a session is allowed, and nothing else ever gets it.
//
// The files are named by module id, the same convention the public content uses
// (src/content/<id>.md). Module 68 is defend-your-work, module 71 is the
// interview drill.
import defendYourWork from '../src/private/74.md';
import interviewDrill from '../src/private/77.md';

/** The gated content, keyed by the gated path form `/<track>/<slug>`. */
const CONTENT: Record<string, string> = {
	'/runtime/defend-your-work': defendYourWork,
	'/runtime/interview-drill': interviewDrill,
};

/**
 * The raw markdown for a gated module, or null when the path is not one of the
 * gated modules. The key is the same path form the client requests and the
 * Worker gates on, so the two cannot disagree: to gate another page, add it in
 * gated.ts, put its markdown at src/private/<id>.md, and add one line here.
 */
export function gatedMarkdown(trackSlug: string, moduleSlug: string): string | null {
	return CONTENT[`/${trackSlug}/${moduleSlug}`] ?? null;
}
