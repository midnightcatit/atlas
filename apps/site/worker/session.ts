import { SignJWT, jwtVerify } from 'jose';
import type { Env } from './env';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days
const STATE_TTL_SECONDS = 600;
const MIN_SECRET_BYTES = 32;

export const DEV_SESSION_COOKIE = 'atlas_session';
export const DEV_STATE_COOKIE = 'atlas_oauth_state';
export const PROD_SESSION_COOKIE = '__Host-atlas_session';
export const PROD_STATE_COOKIE = '__Host-atlas_oauth_state';

export interface SessionPayload {
	email: string;
	name: string | null;
}

export interface OAuthState {
	/** Random value echoed through Google, bound to one sign-in attempt. */
	state: string;
	/** Random value echoed in the id_token and checked when it is verified. */
	nonce: string;
	/** Local path to return to after sign-in. Empty means the home page. */
	redirect: string;
}

export function secureCookies(env: Env): boolean {
	return env.ENVIRONMENT === 'production';
}

export function sessionCookieName(env: Env): string {
	return secureCookies(env) ? PROD_SESSION_COOKIE : DEV_SESSION_COOKIE;
}

export function stateCookieName(env: Env): string {
	return secureCookies(env) ? PROD_STATE_COOKIE : DEV_STATE_COOKIE;
}

export function sessionTtlSeconds(): number {
	return SESSION_TTL_SECONDS;
}

function enc(s: string): Uint8Array {
	return new TextEncoder().encode(s);
}

function sessionKey(env: Env): Uint8Array {
	const bytes = enc(env.SESSION_SECRET ?? '');
	if (bytes.length < MIN_SECRET_BYTES) {
		throw new Error(`SESSION_SECRET must be at least ${MIN_SECRET_BYTES} bytes`);
	}
	return bytes;
}

export async function signSession(env: Env, payload: SessionPayload): Promise<string> {
	return new SignJWT({ email: payload.email, name: payload.name ?? null })
		.setProtectedHeader({ alg: 'HS256' })
		.setIssuedAt()
		.setExpirationTime(`${SESSION_TTL_SECONDS}s`)
		.sign(sessionKey(env));
}

export async function verifySession(env: Env, token: string): Promise<SessionPayload | null> {
	try {
		const { payload } = await jwtVerify(token, sessionKey(env), { algorithms: ['HS256'] });
		if (typeof payload.email === 'string') {
			return { email: payload.email, name: typeof payload.name === 'string' ? payload.name : null };
		}
		return null;
	} catch {
		return null;
	}
}

/**
 * Sign the OAuth CSRF state that rides through Google in the state param.
 *
 * The signature proves the state is ours and was not edited on the way back,
 * and it carries the path to return to. The signature alone is replayable, so
 * the callback also requires the state cookie and checks the two agree (see
 * oauthStateMatchesCookie). The cookie is what binds the attempt to one browser.
 */
export async function signOAuthState(env: Env, payload: OAuthState): Promise<string> {
	return new SignJWT({ s: payload.state, n: payload.nonce, r: payload.redirect })
		.setProtectedHeader({ alg: 'HS256' })
		.setIssuedAt()
		.setExpirationTime(`${STATE_TTL_SECONDS}s`)
		.sign(sessionKey(env));
}

export async function verifyOAuthState(env: Env, token: string): Promise<OAuthState | null> {
	try {
		const { payload } = await jwtVerify(token, sessionKey(env), { algorithms: ['HS256'] });
		if (typeof payload.s === 'string' && typeof payload.n === 'string') {
			return {
				state: payload.s,
				nonce: payload.n,
				redirect: typeof payload.r === 'string' ? payload.r : '',
			};
		}
		return null;
	} catch {
		return null;
	}
}

/**
 * Check the browser's state cookie against the verified, signed state. A valid
 * signed state alone is the login CSRF hole, because an attacker can mint one in
 * their own browser and pass the victim its callback URL. The cookie value is
 * `<state>.<nonce>`, set by the login route and readable only by this origin, so
 * requiring it and comparing in constant time binds the finishing sign-in to the
 * browser that began it.
 */
export function oauthStateMatchesCookie(signed: OAuthState, cookieValue: string): boolean {
	if (!cookieValue) return false;
	const [cookieState, cookieNonce] = cookieValue.split('.');
	if (!cookieState || !cookieNonce) return false;
	return (
		timingSafeEqualStr(cookieState, signed.state) && timingSafeEqualStr(cookieNonce, signed.nonce)
	);
}

/** Constant-time string comparison, so the state and nonce checks leak no timing. */
export function timingSafeEqualStr(a: string, b: string): boolean {
	const ab = enc(a);
	const bb = enc(b);
	if (ab.length !== bb.length) return false;
	let out = 0;
	for (let i = 0; i < ab.length; i++) {
		out |= ab[i]! ^ bb[i]!;
	}
	return out === 0;
}

export interface CookieOptions {
	maxAge: number;
	secure: boolean;
	httpOnly?: boolean;
	sameSite?: 'Lax' | 'Strict' | 'None';
	path?: string;
}

/** Serialize one Set-Cookie header value for the session and state cookies. */
export function serializeCookie(name: string, value: string, options: CookieOptions): string {
	const parts = [`${name}=${value}`, `Path=${options.path ?? '/'}`, `SameSite=${options.sameSite ?? 'Lax'}`];
	if (options.httpOnly !== false) parts.push('HttpOnly');
	if (options.secure) parts.push('Secure');
	parts.push(`Max-Age=${options.maxAge}`);
	return parts.join('; ');
}

/** Read one cookie value from a request header, or null when it is absent. */
export function readCookie(request: Request, name: string): string | null {
	const header = request.headers.get('Cookie');
	if (!header) return null;
	for (const part of header.split(';')) {
		const trimmed = part.trim();
		const eq = trimmed.indexOf('=');
		if (eq === -1) continue;
		if (trimmed.slice(0, eq) === name) return decodeURIComponent(trimmed.slice(eq + 1));
	}
	return null;
}

/** The signed-in session for a request, or null when there is none or it is invalid. */
export async function currentSession(request: Request, env: Env): Promise<SessionPayload | null> {
	const token = readCookie(request, sessionCookieName(env));
	if (!token) return null;
	return verifySession(env, token);
}

/**
 * A redirect target is accepted only when it is a local path: it must start with
 * a single slash and not a second, so it can never point at another origin. This
 * is belt and braces on top of the signed state, which already cannot be edited.
 */
export function safeLocalPath(value: string | null | undefined): string {
	if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '';
	return value;
}
