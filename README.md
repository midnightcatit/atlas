# metal-to-market

A study of how a computer actually works, from a transistor switching on up to a trading system that has to answer in nanoseconds. Depth first, then breadth.

Every topic has the same three parts:

- **A deep dive.** The mechanism, written out, not glossed. Why it exists, what it costs, where it breaks.
- **A lab.** Runnable code you write and understand yourself, in C++, Rust, or Python. Not generated, not copied.
- **A diagram.** The mechanism sketched inline as a mermaid figure, pannable and zoomable.
- **A chart.** An interactive visualization that shows the mechanism doing something, so you can explain it rather than recite it.

The whole spine is also drawn as one radial concept map at `/map`, generated from the curriculum data so it cannot drift.

Then one more part, kept short: **where it bites in trading and low latency.** Computer architecture and systems are the backbone of quant work. The market is the lens at the end, not the organizing principle.

## Why this exists

Most engineers learn their stack top down. You use a framework, then a runtime, then an OS, then a network, and the layers below stay opaque. That is fine until the job is to make something fast or to explain why it is slow. At that point you need the machine, bottom up: gates, clocks, caches, virtual memory, the kernel, sockets, and the memory model. This repo builds that, one brick at a time, starting as low as it goes.

## Layout

```
docs/PLAN.md            the exhaustive plan and the roadmap
docs/curriculum.md      the full ordered spine, low to high
packages/curriculum/    the spine as typed data: tracks, modules, the quant lens
apps/site/              the site: the concept map, module pages, the charts
labs/                   the runnable code, one directory per module
```

## View and test it

Install once:

```bash
pnpm install
```

Run the site locally with hot reload:

```bash
pnpm dev
```

Open http://localhost:5173. The home page is the curriculum map, `/map` is the radial concept map, and each module is at `/<track>/<slug>`, for example `/foundations/combinational-logic`. Mermaid diagrams and the concept map need no server; they run in the page.

Check the production build the way it will ship:

```bash
pnpm build     # static output in apps/site/build
pnpm preview   # serves the build at http://localhost:4173
```

Run the checks, which are the gate a change has to pass:

```bash
pnpm typecheck   # tsc + svelte-check
pnpm test        # vitest, the curriculum and the site
```

Run a lab:

```bash
cd labs/00-bits-and-gates/rust && cargo test
cd labs/01-combinational-logic/python && python3 demo.py
```

Run every lab at once (C++, Rust and Python; the Rust ones are skipped when cargo is not installed):

```bash
pnpm labs
```

## Deploy

The site is a Cloudflare Worker with static assets, served at <https://atlas.midnightcatit.com>.
`apps/site/wrangler.jsonc` names the Worker `atlas`, serves the built `build/` directory, and
attaches the route for `atlas.midnightcatit.com/*` in the `midnightcatit.com` zone. An unknown
path returns a real 404 through `not_found_handling: "404-page"`.

```bash
pnpm build
cd apps/site && npx wrangler deploy
```

CI (`.github/workflows/ci.yml`) runs on every pull request and on `main`: the gate is install,
typecheck, test and build; the labs run on `main` only (they are slow); and a deploy job ships to
the Worker after both pass. The deploy needs one repository secret, `CLOUDFLARE_API_TOKEN`, scoped
to Workers Scripts edit for the account. Until it is set, the deploy step skips with a note.

## Private pages and Google sign-in

Two pages are for the author only: `/runtime/interview-drill` and
`/runtime/defend-your-work`. Their markdown lives in `apps/site/src/private/`, outside the glob the
site build imports, so their text is not in the built HTML and not in any client chunk. The Worker
bundles that markdown at deploy time and serves it from `GET /api/gated/<track>/<slug>` only to a
session the allowlist permits, with no caching header. The routes are not prerendered: a direct
request without a valid session starts the Google sign-in, a signed-in address that is not allowed
gets the refusal, and an allowed reader's page fetches the content from the Worker and renders it, so
the deep dive never reaches anyone else.

Access is by invitation, not any Google account. The allowlist has three parts:

- **Admins**, in `apps/site/worker/access.ts` as `ADMIN_EMAILS`, plus the optional `ALLOWED_EMAILS`
  comma list from the environment. An admin may open `/admin` and manage the granted list.
- **Allowed domains**, `ALLOWED_DOMAINS` in the same file. Any address at the domain, any local
  part, may read the private pages but is not an admin.
- **Granted emails**, held in the `ACCESS` KV namespace. An admin adds and removes them at `/admin`.
  A grant gives access, never admin.

A verified Google account that is not on the list gets a plain refusal (403) that says access is by
invitation and names the account to ask; no session is minted, so the page never reaches them. A
signed-in address that is later removed gets the same refusal on its next request, because the list
is checked on every request, not just at sign-in.

The admin page lives at `/admin`. It lists the baseline and the granted emails with when each was
added and by whom, offers add and remove, and shows the recent changes and the last few sign-ins per
address. Every change is a same-origin POST from an admin, and each one is recorded in the audit
ring in KV. The admin state is computed from the allowlist on each request, never read from the
session cookie, so the account bar's Admin link appears only for an admin.

The gate lives in `apps/site/worker/`:

- The list of private paths is one constant, `GATED_PATHS` in `apps/site/src/lib/gated.ts`. Add a
  path there to gate another page, move its markdown to `apps/site/src/private/<id>.md`, add one line
  in `worker/gated-content.ts`, and make sure it sits under a prefix the Worker runs first for in
  `apps/site/wrangler.jsonc` (`assets.run_worker_first`, currently `/runtime/*`, `/auth/*`, `/admin/*`
  and `/api/gated/*`).
- The allowlist and its matching are in `apps/site/worker/access.ts`, and the KV helpers for the
  granted list and the audit ring are in the same file.
- `worker/index.ts` handles `/auth/login`, `/auth/callback`, `/auth/logout` and `/auth/me`, gates the
  private paths, serves the gated content from `/api/gated/<track>/<slug>`, and routes `/admin` and
  `/admin/api/*`. `worker/admin.ts` holds the admin API and the refusal pages, and
  `worker/gated-content.ts` bundles the gated markdown into the Worker. Everything else is served from
  the static build, unchanged.
- The session is a JWT in an httpOnly, Secure, SameSite=Lax cookie that lasts 14 days, the same
  shape strideguide uses. In production the cookie is `__Host-`-prefixed; in local dev it is not,
  because dev runs over http. `/auth/logout` clears it.

### What the author has to set up

1. Create a Google OAuth client of type **Web application** in the Google Cloud console, and add the
   authorized redirect URI `https://atlas.midnightcatit.com/auth/callback`. Add
   `http://localhost:8787/auth/callback` as well if you want to sign in locally. Copy the client id
   and the client secret.

2. Create the KV namespace that holds the granted emails, and paste its id into
   `apps/site/wrangler.jsonc` in place of `REPLACE_WITH_ACCESS_NAMESPACE_ID`:

   ```bash
   cd apps/site
   npx wrangler kv namespace create ACCESS
   ```

3. Set the three values on the Worker. They are secrets, so they are never committed:

   ```bash
   cd apps/site
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   npx wrangler secret put SESSION_SECRET   # at least 32 random bytes, e.g. openssl rand -base64 48
   ```

4. For local sign-in, copy `apps/site/.dev.vars.example` to `apps/site/.dev.vars` and fill in the
   same values. `apps/site/.dev.vars` is gitignored. Then serve the built site through the Worker:

   ```bash
   pnpm build
   cd apps/site && npx wrangler dev
   ```

Until the three values are set, a request to a private page, to any `/auth` route, or to
`/api/gated/*` fails; the public site is unaffected, because only `/runtime/*`, `/auth/*`, `/admin/*`
and `/api/gated/*` reach the Worker.

## Status

The whole spine is written (78 modules, 00 to 77), each with a deep dive, a plain read, a lens, and
figures, and most with a lab in Rust and Python (C++ for the machine-level ones). Beyond the spine:
four journeys with drill-downs, 116 system designs, five guided projects with runnable starters, the
concept map, the atlas with search, the glossary index, the review queue, and the two reading
registers.
