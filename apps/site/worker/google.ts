import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import type { Env } from './env';
import { timingSafeEqualStr } from './session';

const GOOGLE_AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';
const googleJwks = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

/**
 * The redirect URI must match one registered on the Google OAuth client. It is
 * built from the request origin, so production uses
 * https://atlas.midnightcatit.com/auth/callback and local dev uses
 * http://localhost:8787/auth/callback.
 */
export function redirectUri(origin: string): string {
	return `${origin}/auth/callback`;
}

export function buildGoogleAuthUrl(env: Env, origin: string, state: string, nonce: string): string {
	const params = new URLSearchParams({
		client_id: env.GOOGLE_CLIENT_ID,
		redirect_uri: redirectUri(origin),
		response_type: 'code',
		scope: 'openid email profile',
		access_type: 'online',
		include_granted_scopes: 'true',
		prompt: 'select_account',
		state,
		nonce,
	});
	return `${GOOGLE_AUTHORIZE}?${params.toString()}`;
}

interface GoogleTokenResponse {
	id_token?: string;
	error?: string;
	error_description?: string;
}

export async function exchangeCodeForTokens(
	env: Env,
	origin: string,
	code: string,
): Promise<GoogleTokenResponse> {
	const res = await fetch(GOOGLE_TOKEN, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			client_id: env.GOOGLE_CLIENT_ID,
			client_secret: env.GOOGLE_CLIENT_SECRET,
			code,
			grant_type: 'authorization_code',
			redirect_uri: redirectUri(origin),
		}),
	});
	return (await res.json()) as GoogleTokenResponse;
}

export interface GoogleIdentity {
	email: string;
	name: string | null;
}

export async function verifyGoogleIdToken(
	env: Env,
	idToken: string,
	expectedNonce: string,
): Promise<GoogleIdentity> {
	if (!expectedNonce) throw new Error('missing expected nonce');
	const { payload } = await jwtVerify(idToken, googleJwks, {
		algorithms: ['RS256'],
		issuer: ['https://accounts.google.com', 'accounts.google.com'],
		audience: env.GOOGLE_CLIENT_ID,
	});
	if (typeof payload.nonce !== 'string' || !timingSafeEqualStr(payload.nonce, expectedNonce)) {
		throw new Error('id_token nonce mismatch');
	}
	if (payload.email_verified !== true) throw new Error('email not verified');
	return identityFromClaims(payload);
}

function identityFromClaims(p: JWTPayload): GoogleIdentity {
	return {
		email: String(p.email ?? ''),
		name: typeof p.name === 'string' ? p.name : null,
	};
}
