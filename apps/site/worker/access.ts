import type { Env } from './env';

/**
 * Who may reach the private pages, and who may manage that list.
 *
 * The baseline lives here in code, not in KV, so the site is never locked out
 * by an empty namespace:
 *
 * - ADMIN_EMAILS are the admins: two fixed addresses. An admin may open /admin
 *   and add or remove granted emails, or flag a grant as admin.
 * - ADMIN_DOMAINS grant admin to any address at the domain, any local part.
 * - ALLOWED_DOMAINS grant access (not admin) to any address at the domain, any
 *   local part. midnightcatit.com is on both lists, so its addresses are admins
 *   and reach the private pages.
 * - env.ALLOWED_EMAILS is an optional comma list of extra addresses, merged
 *   into the admin list, so an admin can be added without a code change.
 *
 * Everything is compared case-insensitively. A KV grant (see the helpers below)
 * adds access to one address; it makes that address an admin only when its
 * grant carries the admin flag.
 */
export const ADMIN_EMAILS = ['samuelagyen@gmail.com', 'midnightcatit@gmail.com'] as const;
/** Any address at one of these domains is an admin. */
export const ADMIN_DOMAINS = ['midnightcatit.com'] as const;
export const ALLOWED_DOMAINS = ['midnightcatit.com'] as const;

/** Trim and lowercase an address, the one normal form used everywhere. */
export function normalizeEmail(value: string | null | undefined): string {
	return (value ?? '').trim().toLowerCase();
}

/** Split a comma list into normalized, de-duplicated addresses, dropping blanks. */
export function parseEmailList(value: string | null | undefined): string[] {
	if (!value) return [];
	const out: string[] = [];
	for (const part of value.split(',')) {
		const email = normalizeEmail(part);
		if (email && !out.includes(email)) out.push(email);
	}
	return out;
}

/** The baseline admin addresses: the constant plus the optional env list. */
export function baselineAdminEmails(env: Pick<Env, 'ALLOWED_EMAILS'>): string[] {
	const out = ADMIN_EMAILS.map(normalizeEmail);
	for (const email of parseEmailList(env.ALLOWED_EMAILS)) {
		if (!out.includes(email)) out.push(email);
	}
	return out;
}

/** The allowed domains, normalized. */
export function allowedDomains(): string[] {
	return ALLOWED_DOMAINS.map(normalizeEmail);
}

/** The admin domains, normalized. Any address here is an admin. */
export function adminDomains(): string[] {
	return ADMIN_DOMAINS.map(normalizeEmail);
}

function emailDomain(email: string): string {
	const at = email.lastIndexOf('@');
	return at === -1 ? '' : email.slice(at + 1);
}

/**
 * Whether an address is an admin by the baseline alone: an exact match in the
 * baseline admin list, or any address at an admin domain. A KV-granted admin is
 * checked separately, in isAdmin.
 */
export function isBaselineAdmin(
	email: string | null | undefined,
	env: Pick<Env, 'ALLOWED_EMAILS'>,
): boolean {
	const value = normalizeEmail(email);
	if (!value) return false;
	if (baselineAdminEmails(env).includes(value)) return true;
	return adminDomains().includes(emailDomain(value));
}

/**
 * Whether an address is allowed by the baseline alone: an admin, or any address
 * at an allowed domain. The KV grant list is checked separately, in hasAccess.
 */
export function isBaselineAllowed(
	email: string | null | undefined,
	env: Pick<Env, 'ALLOWED_EMAILS'>,
): boolean {
	const value = normalizeEmail(email);
	if (!value) return false;
	if (isBaselineAdmin(value, env)) return true;
	return allowedDomains().includes(emailDomain(value));
}

/** One granted email, as stored in KV. */
export interface Grant {
	grantedAt: string;
	/** The admin who added it. */
	by: string;
	note?: string;
	/** True when an admin flagged this address as an admin too. */
	admin?: boolean;
}

/** One entry in the audit ring: who changed the list, and when. */
export interface AuditEntry {
	at: string;
	by: string;
	action: 'grant' | 'revoke' | 'admin' | 'unadmin';
	email: string;
	note?: string;
}

const GRANT_PREFIX = 'grant:';
const SIGNIN_PREFIX = 'signin:';
const AUDIT_KEY = 'audit';
/** How many recent sign-ins to keep per address. */
const SIGNIN_RING_MAX = 5;
/** How many audit entries to keep. */
const AUDIT_MAX = 100;

export function grantKey(email: string): string {
	return `${GRANT_PREFIX}${normalizeEmail(email)}`;
}

/** Every granted email in KV, sorted by address. */
export async function listGrants(kv: KVNamespace): Promise<{ email: string; grant: Grant }[]> {
	const out: { email: string; grant: Grant }[] = [];
	let cursor: string | undefined;
	for (;;) {
		const page = await kv.list({ prefix: GRANT_PREFIX, cursor });
		for (const key of page.keys) {
			const grant = await kv.get<Grant>(key.name, 'json');
			if (grant) out.push({ email: key.name.slice(GRANT_PREFIX.length), grant });
		}
		if (page.list_complete) break;
		cursor = page.cursor;
	}
	out.sort((a, b) => a.email.localeCompare(b.email));
	return out;
}

/**
 * Whether an address may see the private pages: the baseline, or a KV grant.
 * This is the boundary the gate and the admin API both call, so a removed grant
 * takes effect on the next request.
 */
export async function hasAccess(env: Env, email: string | null | undefined): Promise<boolean> {
	const value = normalizeEmail(email);
	if (!value) return false;
	if (isBaselineAllowed(value, env)) return true;
	const grant = await env.ACCESS.get<Grant>(grantKey(value), 'json');
	return grant !== null;
}

/**
 * Whether an address is an admin: the baseline, or a KV grant whose grant
 * carries the admin flag. This is the boundary the gate, the admin API and
 * /auth/me all call, so flagging or unflagging a grant takes effect at once.
 */
export async function isAdmin(env: Env, email: string | null | undefined): Promise<boolean> {
	const value = normalizeEmail(email);
	if (!value) return false;
	if (isBaselineAdmin(value, env)) return true;
	const grant = await env.ACCESS.get<Grant>(grantKey(value), 'json');
	return grant?.admin === true;
}

/** Add a granted email and record who did it. */
export async function grantAccess(
	env: Env,
	email: string,
	by: string,
	note?: string,
): Promise<Grant> {
	const value = normalizeEmail(email);
	const actor = normalizeEmail(by);
	const trimmed = note?.trim();
	const existing = await env.ACCESS.get<Grant>(grantKey(value), 'json');
	const grant: Grant = { grantedAt: new Date().toISOString(), by: actor };
	// Re-adding an existing grant keeps its admin flag, so an old admin is not
	// quietly demoted by a second add.
	if (existing?.admin) grant.admin = true;
	if (trimmed) grant.note = trimmed;
	await env.ACCESS.put(grantKey(value), JSON.stringify(grant));
	await appendAudit(env, {
		at: grant.grantedAt,
		by: actor,
		action: 'grant',
		email: value,
		...(trimmed ? { note: trimmed } : {}),
	});
	return grant;
}

/**
 * Set or clear the admin flag on an existing KV grant, and record who did it.
 * A baseline address is admin (or access) by rule, so it has no grant to flag;
 * returns null in that case and when there is no grant for the address.
 */
export async function setGrantAdmin(
	env: Env,
	email: string,
	admin: boolean,
	by: string,
): Promise<Grant | null> {
	const value = normalizeEmail(email);
	if (isBaselineAllowed(value, env)) return null;
	const existing = await env.ACCESS.get<Grant>(grantKey(value), 'json');
	if (existing === null) return null;
	const next: Grant = { ...existing };
	if (admin) next.admin = true;
	else delete next.admin;
	await env.ACCESS.put(grantKey(value), JSON.stringify(next));
	await appendAudit(env, {
		at: new Date().toISOString(),
		by: normalizeEmail(by),
		action: admin ? 'admin' : 'unadmin',
		email: value,
	});
	return next;
}

/**
 * Remove a granted email. A baseline address (admin or allowed domain) cannot be
 * removed here, because it lives in code; returns false in that case and when
 * there is no grant to remove.
 */
export async function revokeAccess(env: Env, email: string, by: string): Promise<boolean> {
	const value = normalizeEmail(email);
	if (isBaselineAllowed(value, env)) return false;
	const existing = await env.ACCESS.get(grantKey(value));
	if (existing === null) return false;
	await env.ACCESS.delete(grantKey(value));
	await appendAudit(env, {
		at: new Date().toISOString(),
		by: normalizeEmail(by),
		action: 'revoke',
		email: value,
	});
	return true;
}

/** The audit ring, newest first. */
export async function listAudit(env: Env): Promise<AuditEntry[]> {
	const entries = await env.ACCESS.get<AuditEntry[]>(AUDIT_KEY, 'json');
	return Array.isArray(entries) ? entries : [];
}

async function appendAudit(env: Env, entry: AuditEntry): Promise<void> {
	const entries = await listAudit(env);
	entries.unshift(entry);
	await env.ACCESS.put(AUDIT_KEY, JSON.stringify(entries.slice(0, AUDIT_MAX)));
}

/** Record one sign-in for an address, as a small ring, newest first. */
export async function recordSignIn(env: Env, email: string): Promise<void> {
	const value = normalizeEmail(email);
	if (!value) return;
	const key = `${SIGNIN_PREFIX}${value}`;
	const ring = (await env.ACCESS.get<string[]>(key, 'json')) ?? [];
	ring.unshift(new Date().toISOString());
	await env.ACCESS.put(key, JSON.stringify(ring.slice(0, SIGNIN_RING_MAX)));
}

/** The recent sign-ins for an address, newest first. */
export async function recentSignIns(env: Env, email: string): Promise<string[]> {
	const ring = await env.ACCESS.get<string[]>(`${SIGNIN_PREFIX}${normalizeEmail(email)}`, 'json');
	return Array.isArray(ring) ? ring : [];
}
