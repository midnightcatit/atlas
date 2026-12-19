import type { Env } from './env';
import { currentSession } from './session';
import {
	adminDomains,
	allowedDomains,
	baselineAdminEmails,
	grantAccess,
	isAdmin,
	isBaselineAllowed,
	listAudit,
	listGrants,
	normalizeEmail,
	recentSignIns,
	revokeAccess,
	setGrantAdmin,
} from './access';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function json(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
	});
}

const PAGE_STYLE =
	"margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;background:#14120f;color:#e9e5dc;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;";
const CARD_STYLE =
	'width:100%;max-width:28rem;border:1px solid #3a352c;border-radius:12px;padding:24px;';

/**
 * The refusal for a signed-in address that is not on the list. It says access is
 * by invitation, names the account to ask, and carries nothing of the gated
 * content. Shown both when a non-allowed address finishes sign-in and when a
 * session's address is no longer allowed.
 */
export function refusalPage(email: string | null | undefined, env: Env): Response {
	const admins = baselineAdminEmails(env);
	const contact = admins[0] ?? 'the site owner';
	const who = normalizeEmail(email);
	const html = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="robots" content="noindex" />
		<title>Access is by invitation</title>
	</head>
	<body style="${PAGE_STYLE}">
		<main style="${CARD_STYLE}">
			<h1 style="margin:0 0 12px;font-size:1.125rem;">Access is by invitation</h1>
			<p style="margin:0 0 12px;font-size:0.9375rem;line-height:1.5;">
				This site is invitation only.${who ? ` The account <span style="font-family:ui-monospace,monospace;">${escapeHtml(who)}</span> is not on the list.` : ''}
			</p>
			<p style="margin:0 0 20px;font-size:0.9375rem;line-height:1.5;">
				Ask <span style="font-family:ui-monospace,monospace;">${escapeHtml(contact)}</span> to add your address, then sign in again.
			</p>
			<a href="/auth/logout?redirect=/" style="display:inline-block;color:#e9e5dc;text-decoration:underline;font-size:0.9375rem;">Sign out</a>
			<a href="/" style="display:inline-block;margin-left:16px;color:#e9e5dc;text-decoration:underline;font-size:0.9375rem;">Back to the site</a>
		</main>
	</body>
</html>`;
	return new Response(html, {
		status: 403,
		headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
	});
}

/**
 * The refusal for a signed-in reader who is not an admin, on an admin-only page
 * like the runtime track. It says access is restricted and carries nothing of the
 * page. Shown when a session's address is allowed but not an admin, and when a
 * non-admin requests the admin-only content API.
 */
export function restrictedPage(): Response {
	const html = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="robots" content="noindex" />
		<title>This part of the site is restricted</title>
	</head>
	<body style="${PAGE_STYLE}">
		<main style="${CARD_STYLE}">
			<h1 style="margin:0 0 12px;font-size:1.125rem;">This part of the site is restricted</h1>
			<p style="margin:0 0 20px;font-size:0.9375rem;line-height:1.5;">
				This page is open to the site owner only. Your account can read the private pages, but it is
				not an admin.
			</p>
			<a href="/" style="display:inline-block;color:#e9e5dc;text-decoration:underline;font-size:0.9375rem;">Back to the site</a>
		</main>
	</body>
</html>`;
	return new Response(html, {
		status: 403,
		headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
	});
}

/** The refusal for a signed-in, allowed user who is not an admin, on /admin. */
export function forbiddenPage(): Response {
	const html = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="robots" content="noindex" />
		<title>Not your page</title>
	</head>
	<body style="${PAGE_STYLE}">
		<main style="${CARD_STYLE}">
			<h1 style="margin:0 0 12px;font-size:1.125rem;">This page is for the site owner</h1>
			<p style="margin:0 0 20px;font-size:0.9375rem;line-height:1.5;">
				Your account can read the private pages, but it is not an admin, so it cannot manage the list.
			</p>
			<a href="/" style="display:inline-block;color:#e9e5dc;text-decoration:underline;font-size:0.9375rem;">Back to the site</a>
		</main>
	</body>
</html>`;
	return new Response(html, {
		status: 403,
		headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
	});
}

/**
 * Same-origin check for a mutating request. The admin page is served from the
 * same origin, so its fetch carries an Origin equal to the request's own origin.
 * A cross-site form post carries a different Origin, or none, and is refused.
 */
function sameOrigin(request: Request, url: URL): boolean {
	const origin = request.headers.get('Origin');
	return origin !== null && origin === url.origin;
}

async function grantsPayload(env: Env): Promise<unknown> {
	const [grants, audit] = await Promise.all([listGrants(env.ACCESS), listAudit(env)]);
	const withSignIns = await Promise.all(
		grants.map(async (row) => ({ ...row, signIns: await recentSignIns(env, row.email) })),
	);
	return {
		baseline: {
			admins: baselineAdminEmails(env),
			adminDomains: adminDomains(),
			domains: allowedDomains(),
		},
		grants: withSignIns,
		audit,
	};
}

/**
 * The admin API behind /admin. Every route requires a signed-in admin, checked
 * server-side on each request, and every mutation is a POST from the same origin.
 * The list itself is read with GET; nothing that changes state is a GET.
 */
export async function handleAdminApi(request: Request, env: Env, url: URL): Promise<Response> {
	const session = await currentSession(request, env);
	if (!session) return json({ error: 'unauthorized' }, 401);
	if (!(await isAdmin(env, session.email))) return json({ error: 'forbidden' }, 403);

	const path = url.pathname;

	if (path === '/admin/api/grants' && request.method === 'GET') {
		return json(await grantsPayload(env));
	}

	if (MUTATING.has(request.method) && !sameOrigin(request, url)) {
		return json({ error: 'csrf_origin_rejected' }, 403);
	}

	if (path === '/admin/api/grants' && request.method === 'POST') {
		const body = (await request.json().catch(() => null)) as {
			email?: unknown;
			note?: unknown;
		} | null;
		const email = normalizeEmail(typeof body?.email === 'string' ? body.email : null);
		if (!email || !email.includes('@')) {
			return json({ error: 'invalid_email', message: 'Enter an email address.' }, 400);
		}
		if (isBaselineAllowed(email, env)) {
			return json(
				{ error: 'already_allowed', message: 'That address already has access from the baseline.' },
				400,
			);
		}
		const note = typeof body?.note === 'string' ? body.note : undefined;
		await grantAccess(env, email, session.email, note);
		return json(await grantsPayload(env));
	}

	if (path === '/admin/api/grants/remove' && request.method === 'POST') {
		const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
		const email = normalizeEmail(typeof body?.email === 'string' ? body.email : null);
		if (!email) return json({ error: 'invalid_email', message: 'Enter an email address.' }, 400);
		if (isBaselineAllowed(email, env)) {
			return json(
				{
					error: 'baseline',
					message: 'That address has access from the baseline and cannot be removed here.',
				},
				400,
			);
		}
		const removed = await revokeAccess(env, email, session.email);
		if (!removed) return json({ error: 'not_found', message: 'No grant for that address.' }, 404);
		return json(await grantsPayload(env));
	}

	if (path === '/admin/api/grants/admin' && request.method === 'POST') {
		const body = (await request.json().catch(() => null)) as {
			email?: unknown;
			admin?: unknown;
		} | null;
		const email = normalizeEmail(typeof body?.email === 'string' ? body.email : null);
		if (!email) return json({ error: 'invalid_email', message: 'Enter an email address.' }, 400);
		if (typeof body?.admin !== 'boolean') {
			return json({ error: 'invalid_admin', message: 'Say whether to set or clear admin.' }, 400);
		}
		if (isBaselineAllowed(email, env)) {
			return json(
				{
					error: 'baseline',
					message: 'That address is admin or access by the baseline, so its flag is set there.',
				},
				400,
			);
		}
		const updated = await setGrantAdmin(env, email, body.admin, session.email);
		if (!updated) return json({ error: 'not_found', message: 'No grant for that address.' }, 404);
		return json(await grantsPayload(env));
	}

	return json({ error: 'not_found' }, 404);
}
