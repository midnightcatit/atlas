import { describe, expect, it } from 'vitest';
import {
	ADMIN_EMAILS,
	ALLOWED_DOMAINS,
	grantAccess,
	hasAccess,
	isAdminEmail,
	isBaselineAllowed,
	listAudit,
	normalizeEmail,
	parseEmailList,
	recentSignIns,
	recordSignIn,
	revokeAccess,
} from './access';
import type { Env } from './env';

const env = { ALLOWED_EMAILS: undefined };

/** A tiny in-memory stand-in for the ACCESS KV namespace. */
function fakeEnv(): Env {
	const store = new Map<string, string>();
	const kv = {
		async get(key: string, type?: string) {
			const value = store.get(key);
			if (value === undefined) return null;
			return type === 'json' ? JSON.parse(value) : value;
		},
		async put(key: string, value: string) {
			store.set(key, value);
		},
		async delete(key: string) {
			store.delete(key);
		},
		async list({ prefix = '' }: { prefix?: string } = {}) {
			const keys = [...store.keys()]
				.filter((name) => name.startsWith(prefix))
				.sort()
				.map((name) => ({ name }));
			return { keys, list_complete: true, cursor: undefined };
		},
	} as unknown as KVNamespace;
	return { ACCESS: kv } as unknown as Env;
}

describe('normalizeEmail', () => {
	it('trims and lowercases, and treats null and undefined as empty', () => {
		expect(normalizeEmail('  Sam@Example.COM ')).toBe('sam@example.com');
		expect(normalizeEmail(null)).toBe('');
		expect(normalizeEmail(undefined)).toBe('');
	});
});

describe('parseEmailList', () => {
	it('splits, trims, lowercases, drops blanks and de-duplicates', () => {
		expect(parseEmailList(' A@x.com , b@y.com ,, a@x.com ')).toEqual(['a@x.com', 'b@y.com']);
		expect(parseEmailList('')).toEqual([]);
		expect(parseEmailList(undefined)).toEqual([]);
	});
});

describe('isAdminEmail', () => {
	it('matches the baseline admin list, case-insensitively', () => {
		expect(isAdminEmail(ADMIN_EMAILS[0], env)).toBe(true);
		expect(isAdminEmail(ADMIN_EMAILS[0].toUpperCase(), env)).toBe(true);
	});

	it('merges the optional env list into the admins', () => {
		expect(isAdminEmail('extra@example.com', { ALLOWED_EMAILS: 'extra@example.com' })).toBe(true);
		expect(isAdminEmail('extra@example.com', env)).toBe(false);
	});

	it('does not make an allowed domain an admin', () => {
		expect(isAdminEmail(`anyone@${ALLOWED_DOMAINS[0]}`, env)).toBe(false);
	});

	it('is false for an empty address', () => {
		expect(isAdminEmail('', env)).toBe(false);
		expect(isAdminEmail(null, env)).toBe(false);
	});
});

describe('isBaselineAllowed', () => {
	it('allows an admin', () => {
		expect(isBaselineAllowed(ADMIN_EMAILS[0], env)).toBe(true);
	});

	it('allows any local part at an allowed domain, case-insensitively', () => {
		expect(isBaselineAllowed(`someone@${ALLOWED_DOMAINS[0]}`, env)).toBe(true);
		expect(isBaselineAllowed(`Someone@${ALLOWED_DOMAINS[0].toUpperCase()}`, env)).toBe(true);
	});

	it('refuses another domain and an empty address', () => {
		expect(isBaselineAllowed('someone@example.com', env)).toBe(false);
		expect(isBaselineAllowed('', env)).toBe(false);
		expect(isBaselineAllowed(null, env)).toBe(false);
	});
});

describe('the KV grant list', () => {
	it('grants access on add and takes it away on remove', async () => {
		const e = fakeEnv();
		expect(await hasAccess(e, 'granted@example.com')).toBe(false);
		await grantAccess(e, 'Granted@Example.com', 'samuelagyen@gmail.com', 'note');
		expect(await hasAccess(e, 'granted@example.com')).toBe(true);
		expect(await revokeAccess(e, 'granted@example.com', 'samuelagyen@gmail.com')).toBe(true);
		expect(await hasAccess(e, 'granted@example.com')).toBe(false);
	});

	it('never removes a baseline address', async () => {
		const e = fakeEnv();
		expect(await revokeAccess(e, ADMIN_EMAILS[0], 'samuelagyen@gmail.com')).toBe(false);
		expect(await revokeAccess(e, `x@${ALLOWED_DOMAINS[0]}`, 'samuelagyen@gmail.com')).toBe(false);
	});

	it('records each change in the audit ring, newest first', async () => {
		const e = fakeEnv();
		await grantAccess(e, 'a@example.com', 'samuelagyen@gmail.com');
		await revokeAccess(e, 'a@example.com', 'samuelagyen@gmail.com');
		const audit = await listAudit(e);
		expect(audit.map((entry) => entry.action)).toEqual(['revoke', 'grant']);
		expect(audit[0]?.email).toBe('a@example.com');
	});
});

describe('the sign-in ring', () => {
	it('keeps the newest five, newest first', async () => {
		const e = fakeEnv();
		for (let i = 0; i < 7; i++) await recordSignIn(e, 'a@example.com');
		const ring = await recentSignIns(e, 'a@example.com');
		expect(ring).toHaveLength(5);
		expect(ring[0]! >= ring[4]!).toBe(true);
	});
});
