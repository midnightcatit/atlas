/**
 * Bindings the Worker reads. The three secrets are set with `wrangler secret
 * put` for production and live in `.dev.vars` for local `wrangler dev`; none of
 * them is ever committed. `ASSETS` is the static build, wired in wrangler.jsonc.
 * `ACCESS` is the KV namespace that holds the granted emails and the audit ring.
 */
export interface Env {
	ASSETS: Fetcher;
	GOOGLE_CLIENT_ID: string;
	GOOGLE_CLIENT_SECRET: string;
	SESSION_SECRET: string;
	/** Granted emails and the audit ring, wired in wrangler.jsonc. */
	ACCESS: KVNamespace;
	/** Optional comma list of extra admin addresses, merged with ADMIN_EMAILS. */
	ALLOWED_EMAILS?: string;
	/** "production" in the deployed Worker. Absent or anything else means dev. */
	ENVIRONMENT?: string;
}
