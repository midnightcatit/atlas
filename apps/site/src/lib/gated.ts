/**
 * The pages that are private to the author, and the two tiers of privacy.
 *
 * The Worker is the gate. These paths stay in the static build like every
 * other page; what changes is that the Worker refuses to hand their HTML to a
 * request that carries no valid session, and starts the Google sign-in instead
 * (see worker/index.ts). To gate another page, add its path here, and make sure
 * it sits under a prefix the Worker runs first for in wrangler.jsonc
 * (`assets.run_worker_first`).
 *
 * There are two requirements:
 *
 * - GATED_PATHS need an allowed session: a signed-in address on the allowlist.
 * - ADMIN_ONLY_PATHS need an admin session, which is stricter. The runtime and
 *   accelerators track is material about the author's own work, so the whole
 *   track is admin only, not merely allowed: an allowed reader who is not an
 *   admin is refused the page and never has it named anywhere on the site.
 *
 * A path in both sets takes the stricter requirement, because an admin is also
 * allowed, so the two rules compose without a special case.
 */
export const GATED_PATHS = ['/runtime/interview-drill', '/runtime/defend-your-work'] as const;

/** The pages that need an admin session, by prefix: the whole runtime track. */
export const ADMIN_ONLY_PATHS = ['/runtime'] as const;

/** Strip the `.html` suffix and any trailing slash, so every spelling agrees. */
function normalizePath(pathname: string): string {
	let path = pathname;
	if (path.endsWith('.html')) path = path.slice(0, -'.html'.length);
	if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
	return path;
}

/** Whether a path is one of a set of prefixes, or sits beneath one. */
function underAny(path: string, prefixes: readonly string[]): boolean {
	return prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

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
	return underAny(normalizePath(pathname), GATED_PATHS);
}

/**
 * Whether a request path names an admin-only page or anything beneath it. The
 * whole runtime track is admin only, so every module and asset under `/runtime`
 * needs an admin session, not merely an allowed one.
 */
export function isAdminOnlyPath(pathname: string): boolean {
	return underAny(normalizePath(pathname), ADMIN_ONLY_PATHS);
}

/** The requirement a path carries: open to all, allowed, or admin only. */
export type PathTier = 'public' | 'allowed' | 'admin';

/**
 * The tier a path carries. Admin only is checked first, so a path in both sets
 * (the two gated runtime pages) takes the stricter requirement.
 */
export function pathTier(pathname: string): PathTier {
	if (isAdminOnlyPath(pathname)) return 'admin';
	if (isGatedPath(pathname)) return 'allowed';
	return 'public';
}

/** Whether a path needs any session at all (gated or admin only). */
export function isPrivatePath(pathname: string): boolean {
	return pathTier(pathname) !== 'public';
}

/** What a reader's session grants, for deciding what they may open. */
export interface Viewer {
	/** Whether the address is on the allowlist. */
	allowed: boolean;
	/** Whether the address is an admin. An admin is also allowed. */
	admin: boolean;
}

/**
 * Whether a viewer may open a path, by the path's tier. A public path is open to
 * everyone; an allowed path needs an allowed viewer; an admin-only path needs an
 * admin. This is the one rule the navigation, the map, the atlas, the lists and
 * the prose redaction all read, so the site hides exactly what the Worker gates.
 */
export function mayViewPath(pathname: string, viewer: Viewer): boolean {
	const tier = pathTier(pathname);
	if (tier === 'admin') return viewer.admin;
	if (tier === 'allowed') return viewer.allowed;
	return true;
}

/** Whether a piece of rendered html carries a link the viewer may not open. */
function hasHiddenLink(html: string, viewer: Viewer): boolean {
	for (const match of html.matchAll(/\bhref="([^"]*)"/g)) {
		const href = (match[1] ?? '').split(/[?#]/)[0] ?? '';
		if (!mayViewPath(href, viewer)) return true;
	}
	return false;
}

/**
 * Take the links to pages a viewer may not open out of a block of rendered
 * content. A list item that points at a hidden page drops out whole; an inline
 * link is unwrapped to its text. Both rules read the same tier, so naming a page
 * anywhere in the prose follows from adding it in one place. For an admin the
 * function returns the html unchanged, because nothing is hidden from them.
 */
export function redactGatedLinks(html: string, viewer: Viewer): string {
	return html
		.replace(/<li\b[^>]*>[\s\S]*?<\/li>/g, (item) =>
			hasHiddenLink(item, viewer) ? '' : item,
		)
		.replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, (anchor) =>
			hasHiddenLink(anchor, viewer) ? anchor.replace(/<[^>]+>/g, '') : anchor,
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
	const path = normalizePath(pathname);
	return path === ADMIN_PATH || path.startsWith(`${ADMIN_PATH}/`);
}
