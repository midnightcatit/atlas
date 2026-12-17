/**
 * The reader's session, for the client side of the gate.
 *
 * The site is a static single-page app, so a client-side navigation never
 * reaches the Worker that gates the private pages. This is the client's copy of
 * the same answer the Worker gives on a reload: it is fetched once from
 * /auth/me and reused for the life of the page. Sign-in and sign-out both return
 * through a full page load, so the store starts fresh and reads the new cookie
 * then, which is why there is no refresh call here.
 *
 * The value is module state, so every reader of the store sees the one fetch.
 * It is only ever written in the browser: the fetch runs from an effect, which
 * does not run during prerendering, so the server render always sees "unknown".
 */

export interface Session {
	email: string | null;
	name: string | null;
	/** Whether the address may manage the allowlist. Computed by the Worker. */
	admin: boolean;
	/** Whether the address may see the private pages. Computed by the Worker. */
	allowed: boolean;
}

/** What a reader with no session, or no answer yet, resolves to. */
const SIGNED_OUT: Session = { email: null, name: null, admin: false, allowed: false };

let value = $state<Session | null>(null);
let inflight: Promise<void> | null = null;

/** Keep only the fields the site trusts, and never trust the cookie blindly. */
function normalize(data: Partial<Session> | null): Session {
	if (!data || typeof data.email !== 'string' || data.email === '') return SIGNED_OUT;
	return {
		email: data.email,
		name: typeof data.name === 'string' ? data.name : null,
		admin: data.admin === true,
		allowed: data.allowed === true,
	};
}

async function fetchSession(): Promise<void> {
	try {
		const res = await fetch('/auth/me', { headers: { accept: 'application/json' } });
		const data = res.ok ? ((await res.json()) as Partial<Session>) : null;
		value = normalize(data);
	} catch {
		value = SIGNED_OUT;
	}
}

export const session = {
	/** False until the one fetch settles, so a guard can tell unknown from signed out. */
	get ready(): boolean {
		return value !== null;
	},
	get email(): string | null {
		return value?.email ?? null;
	},
	get admin(): boolean {
		return value?.admin ?? false;
	},
	/** Whether the private pages may be shown. False while unknown. */
	get allowed(): boolean {
		return value?.allowed ?? false;
	},
	/** Fetch once, in the browser, and reuse the result. Safe to call from anywhere. */
	load(): void {
		if (typeof window === 'undefined') return;
		if (value !== null || inflight !== null) return;
		inflight = fetchSession().finally(() => {
			inflight = null;
		});
	},
};
