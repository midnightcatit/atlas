/**
 * The pages that are private to the author.
 *
 * The Worker is the gate. These paths stay in the static build like every
 * other page; what changes is that the Worker refuses to hand their HTML to a
 * request that carries no valid session, and starts the Google sign-in instead
 * (see worker/index.ts). To gate another page, add its path here, and make sure
 * it sits under a prefix the Worker runs first for in wrangler.jsonc
 * (`assets.run_worker_first`).
 */
export const GATED_PATHS = ['/runtime/interview-drill', '/runtime/defend-your-work'] as const;

/**
 * Whether a request path names a gated page or anything beneath it.
 *
 * The static adapter writes each page as `<slug>.html`, so the same page
 * arrives as `/runtime/interview-drill`, `/runtime/interview-drill.html`, or
 * `/runtime/interview-drill/`, and anything a page loads for itself sits under
 * its directory. All of those are treated as gated, so a page cannot be reached
 * by a spelling the check does not know. The comparison is exact after the
 * suffix is stripped, so a sibling like `/runtime/interview-drills` is not
 * caught by accident.
 */
export function isGatedPath(pathname: string): boolean {
	let path = pathname;
	if (path.endsWith('.html')) path = path.slice(0, -'.html'.length);
	if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
	return GATED_PATHS.some((gated) => path === gated || path.startsWith(`${gated}/`));
}

/** Whether a piece of rendered html carries a link to a gated page. */
function hasGatedLink(html: string): boolean {
	for (const match of html.matchAll(/\bhref="([^"]*)"/g)) {
		const href = (match[1] ?? '').split(/[?#]/)[0] ?? '';
		if (isGatedPath(href)) return true;
	}
	return false;
}

/**
 * Take the links to gated pages out of a block of rendered content, for a reader
 * who may not see them. A list item that points at a gated page drops out whole;
 * an inline link is unwrapped to its text. Both rules read the same GATED_PATHS,
 * so naming a page anywhere in the prose follows from adding it in one place.
 */
export function redactGatedLinks(html: string): string {
	return html
		.replace(/<li\b[^>]*>[\s\S]*?<\/li>/g, (item) => (hasGatedLink(item) ? '' : item))
		.replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, (anchor) =>
			hasGatedLink(anchor) ? anchor.replace(/<[^>]+>/g, '') : anchor,
		);
}

/**
 * The admin page and its API. It is gated too, but stricter: only an admin may
 * reach it, not merely any allowed address. The Worker runs first for it, so it
 * is added to `assets.run_worker_first` in wrangler.jsonc alongside the gated
 * paths.
 */
export const ADMIN_PATH = '/admin';

/** Whether a request path names the admin page or anything beneath it. */
export function isAdminPath(pathname: string): boolean {
	let path = pathname;
	if (path.endsWith('.html')) path = path.slice(0, -'.html'.length);
	if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
	return path === ADMIN_PATH || path.startsWith(`${ADMIN_PATH}/`);
}
