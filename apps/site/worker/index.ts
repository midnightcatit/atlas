import type { Env } from './env';
import { isAdminOnlyPath, isAdminPath, isGatedPath, pathTier } from '../src/lib/gated';
import { hasAccess, isAdmin, recordSignIn } from './access';
import { forbiddenPage, handleAdminApi, refusalPage, restrictedPage } from './admin';
import { gatedMarkdown } from './gated-content';
import {
	buildGoogleAuthUrl,
	exchangeCodeForTokens,
	verifyGoogleIdToken,
	type GoogleIdentity,
} from './google';
import {
	currentSession,
	oauthStateMatchesCookie,
	readCookie,
	safeLocalPath,
	secureCookies,
	serializeCookie,
	sessionCookieName,
	sessionTtlSeconds,
	signOAuthState,
	signSession,
	stateCookieName,
	verifyOAuthState,
} from './session';

const STATE_TTL_SECONDS = 600;

/** Plain-language text for each failed sign-in, shown on the small error page. */
const AUTH_ERROR_TEXT: Record<string, string> = {
	access_denied: 'You cancelled before finishing. Nothing changed.',
	invalid_oauth_state: 'That sign-in link is no longer valid. Start again to get a fresh one.',
	oauth_state_mismatch:
		'That sign-in link did not match this browser. Start again to get a fresh one.',
	token_exchange_failed: 'Google did not finish the sign-in. Try again in a moment.',
	invalid_id_token: 'The reply from Google could not be verified. Try again.',
	invalid_google_identity: 'Your Google account did not share a verified email address.',
};

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/** A small self-contained page, so a failed sign-in never ends on a bare body. */
function authErrorPage(reason: string, retryPath: string): Response {
	const message = AUTH_ERROR_TEXT[reason] ?? 'Sign-in did not finish. Try again.';
	const html = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="robots" content="noindex" />
		<title>Sign-in did not finish</title>
	</head>
	<body style="margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;background:#14120f;color:#e9e5dc;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;">
		<main style="width:100%;max-width:26rem;border:1px solid #3a352c;border-radius:12px;padding:24px;">
			<h1 style="margin:0 0 12px;font-size:1.125rem;">Sign-in did not finish</h1>
			<p style="margin:0 0 20px;font-size:0.9375rem;line-height:1.5;">${escapeHtml(message)}</p>
			<a href="${escapeHtml(retryPath)}" style="display:inline-block;color:#e9e5dc;text-decoration:underline;font-size:0.9375rem;">Try signing in again</a>
		</main>
	</body>
</html>`;
	return new Response(html, {
		status: 401,
		headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
	});
}

/** Send the browser to /auth/login, remembering where it was headed. */
function startLogin(url: URL): Response {
	const login = new URL('/auth/login', url.origin);
	const target = safeLocalPath(`${url.pathname}${url.search}`);
	if (target) login.searchParams.set('redirect', target);
	return new Response(null, { status: 302, headers: { Location: login.toString() } });
}

async function handleLogin(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url);
	const secure = secureCookies(env);
	const redirect = safeLocalPath(url.searchParams.get('redirect'));
	const state = crypto.randomUUID();
	const nonce = crypto.randomUUID();
	const signedState = await signOAuthState(env, { state, nonce, redirect });

	const headers = new Headers();
	headers.append(
		'Set-Cookie',
		serializeCookie(stateCookieName(env), `${state}.${nonce}`, {
			maxAge: STATE_TTL_SECONDS,
			secure,
			httpOnly: true,
			sameSite: 'Lax',
			path: '/',
		}),
	);
	headers.set('Location', buildGoogleAuthUrl(env, url.origin, signedState, nonce));
	headers.set('Cache-Control', 'no-store');
	return new Response(null, { status: 302, headers });
}

async function handleCallback(
	request: Request,
	env: Env,
	ctx: ExecutionContext,
): Promise<Response> {
	const url = new URL(request.url);
	const secure = secureCookies(env);
	const clearState = serializeCookie(stateCookieName(env), '', {
		maxAge: 0,
		secure,
		httpOnly: true,
		sameSite: 'Lax',
		path: '/',
	});

	const withStateCleared = (response: Response): Response => {
		response.headers.append('Set-Cookie', clearState);
		return response;
	};

	if (url.searchParams.get('error')) {
		return withStateCleared(authErrorPage('access_denied', '/'));
	}

	const code = url.searchParams.get('code');
	const stateParam = url.searchParams.get('state');
	const cookieValue = readCookie(request, stateCookieName(env)) ?? '';
	const signed = stateParam ? await verifyOAuthState(env, stateParam) : null;

	if (!code || !signed) return withStateCleared(authErrorPage('invalid_oauth_state', '/'));
	if (!oauthStateMatchesCookie(signed, cookieValue)) {
		return withStateCleared(authErrorPage('oauth_state_mismatch', '/'));
	}

	const tokens = await exchangeCodeForTokens(env, url.origin, code);
	if (!tokens.id_token) return withStateCleared(authErrorPage('token_exchange_failed', '/'));

	let identity: GoogleIdentity;
	try {
		identity = await verifyGoogleIdToken(env, tokens.id_token, signed.nonce);
	} catch {
		return withStateCleared(authErrorPage('invalid_id_token', '/'));
	}
	if (!identity.email) return withStateCleared(authErrorPage('invalid_google_identity', '/'));

	// Access is by invitation: a verified Google account that is not on the list
	// gets the refusal, and no session is minted, so the gate stays closed even
	// if they come back to a private page.
	if (!(await hasAccess(env, identity.email))) {
		return withStateCleared(refusalPage(identity.email, env));
	}

	const token = await signSession(env, { email: identity.email, name: identity.name });
	// Record the sign-in for the admin view without holding up the redirect.
	ctx.waitUntil(recordSignIn(env, identity.email).catch(() => undefined));
	const headers = new Headers();
	headers.append('Set-Cookie', clearState);
	headers.append(
		'Set-Cookie',
		serializeCookie(sessionCookieName(env), token, {
			maxAge: sessionTtlSeconds(),
			secure,
			httpOnly: true,
			sameSite: 'Lax',
			path: '/',
		}),
	);
	headers.set('Location', signed.redirect || '/');
	headers.set('Cache-Control', 'no-store');
	return new Response(null, { status: 302, headers });
}

function handleLogout(request: Request, env: Env): Response {
	const url = new URL(request.url);
	const headers = new Headers();
	headers.append(
		'Set-Cookie',
		serializeCookie(sessionCookieName(env), '', {
			maxAge: 0,
			secure: secureCookies(env),
			httpOnly: true,
			sameSite: 'Lax',
			path: '/',
		}),
	);
	headers.set('Location', safeLocalPath(url.searchParams.get('redirect')) || '/');
	headers.set('Cache-Control', 'no-store');
	return new Response(null, { status: 302, headers });
}

/** A small JSON reply that a cache must not hold. */
function jsonNoStore(body: unknown, status: number): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
	});
}

/**
 * The gated module content, for a session the allowlist permits.
 *
 * A reader who may not see the page gets nothing of it: no session is 401, a
 * signed-in address that is not allowed is 403, and an unknown path is 404. The
 * reply carries no caching header a proxy could honor, so the deep dive is never
 * kept beyond the one response. The Worker holds the only copy now; the markdown
 * is not in the static build.
 */
async function handleGatedContent(request: Request, env: Env, url: URL): Promise<Response> {
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		return jsonNoStore({ error: 'method_not_allowed' }, 405);
	}
	const rest = url.pathname.slice('/api/gated/'.length);
	const [track, slug, ...extra] = rest.split('/');
	if (!track || !slug || extra.length > 0) return jsonNoStore({ error: 'not_found' }, 404);

	const markdown = gatedMarkdown(track, slug);
	if (markdown === null) return jsonNoStore({ error: 'not_found' }, 404);

	const session = await currentSession(request, env);
	if (!session) return jsonNoStore({ error: 'no_session' }, 401);
	// The content carries the tier of its page. The runtime track is admin only, so
	// an allowed reader who is not an admin is refused the markdown here too, not
	// only on the page, so a direct request to this route leaks nothing.
	const tier = pathTier(`/${track}/${slug}`);
	if (tier === 'admin') {
		if (!(await isAdmin(env, session.email))) return jsonNoStore({ error: 'forbidden' }, 403);
	} else if (!(await hasAccess(env, session.email))) {
		return jsonNoStore({ error: 'forbidden' }, 403);
	}

	return new Response(markdown, {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
			'cache-control': 'no-store',
			vary: 'Cookie',
		},
	});
}

async function handleMe(request: Request, env: Env): Promise<Response> {
	const session = await currentSession(request, env);
	// Admin and access are computed from the allowlist on every request, never
	// read from the cookie, so a change to the list takes effect at once. The
	// client guard reads `allowed` to hide a private page whose grant has lapsed
	// while the cookie is still valid.
	const admin = session ? await isAdmin(env, session.email) : false;
	const allowed = session ? await hasAccess(env, session.email) : false;
	const body = JSON.stringify({
		email: session?.email ?? null,
		name: session?.name ?? null,
		admin,
		allowed,
	});
	return new Response(body, {
		headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
	});
}

/**
 * Serve a private page's own assets to a reader the gate has already passed.
 *
 * A gated route is not prerendered (its content comes from /api/gated), so the
 * asset server has no file for it: it answers the request with the SPA fallback,
 * the 404 page that boots the app and renders the route from the URL. That fallback
 * is served here as a 200, so an authorized visit to a private page is not reported
 * as missing. Any real asset under the path is returned as it is, and a genuine
 * miss stays a 404.
 */
async function serveGatedAssets(request: Request, env: Env): Promise<Response> {
	const response = await env.ASSETS.fetch(request);
	// Only a page navigation gets the fallback rewritten; a missing asset keeps its
	// 404, so the shell is never handed back for a file the page asked for.
	const navigation = (request.headers.get('accept') ?? '').includes('text/html');
	if (response.status !== 404 || !navigation) return response;
	return new Response(response.body, {
		status: 200,
		headers: { 'content-type': 'text/html; charset=utf-8' },
	});
}

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		const path = url.pathname;

		if (path === '/auth/login') return handleLogin(request, env);
		if (path === '/auth/callback') return handleCallback(request, env, ctx);
		if (path === '/auth/logout') return handleLogout(request, env);
		if (path === '/auth/me') return handleMe(request, env);

		// The gated module content. It is routed before the page gate: it is an API
		// the page calls once its session is allowed, not a page of its own, and it
		// carries its own session and allowlist checks.
		if (path === '/api/gated' || path.startsWith('/api/gated/')) {
			return handleGatedContent(request, env, url);
		}

		// The admin API does its own session and admin checks, so it is routed
		// before the page gate.
		if (path.startsWith('/admin/api/')) return handleAdminApi(request, env, url);

		const gated = isGatedPath(path);
		const adminPath = isAdminPath(path);
		const adminOnly = isAdminOnlyPath(path);

		if (gated || adminPath || adminOnly) {
			const session = await currentSession(request, env);
			if (!session) {
				// No valid session, so the page never leaves the Worker: start the
				// Google sign-in instead of handing back the prerendered HTML.
				return startLogin(url);
			}
			// A signed-in address that is not on the list gets the refusal, never
			// the page, so a lapsed or removed grant closes the door at once.
			if (!(await hasAccess(env, session.email))) {
				return refusalPage(session.email, env);
			}
			// The admin page and the admin-only runtime track are stricter still: only
			// an admin, not any allowed user, may reach them. An allowed reader who is
			// not an admin gets a plain refusal and never the page.
			if (adminPath && !(await isAdmin(env, session.email))) {
				return forbiddenPage();
			}
			if (adminOnly && !(await isAdmin(env, session.email))) {
				return restrictedPage();
			}
			// The gate passed: hand back the page's assets (or the SPA fallback).
			return serveGatedAssets(request, env);
		}

		return env.ASSETS.fetch(request);
	},
} satisfies ExportedHandler<Env>;
