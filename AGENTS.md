# AGENTS.md

Guidance for AI agents and humans working in this repo. Keep changes small, verified, and consistent with what is here.

**Read first.** [docs/PLAN.md](./docs/PLAN.md) is the exhaustive plan and the source of truth for what we are building and what is left. Then [README.md](./README.md) for the shape of the project, and [docs/curriculum.md](./docs/curriculum.md) for the ordered spine. The curriculum is the source of truth for what exists; the site renders it, it does not invent it.

## Commands

```bash
pnpm install
pnpm dev          # site on :5173
pnpm typecheck    # tsc + svelte-check across all packages
pnpm test         # vitest, packages/curriculum and apps/site
pnpm build        # static build of the site
pnpm preview      # serve the built site on :4173
```

Scope a command to one package with `pnpm --filter @m2m/site <script>`.

## The curriculum is data

The spine lives in `packages/curriculum/src/tracks.ts` as typed data: ordered tracks, each with ordered modules, each module carrying its id, slug, title, summary, level, lab languages, status, and its quant lens. The site builds the nav, the concept map, and progress from that data. `packages/curriculum/src/journeys.ts` holds the cross-cutting journeys and their drill-down concepts. Two invariants are tested in `packages/curriculum/src/*.test.ts`: ids and slugs are unique, and modules are ordered by a strictly increasing id.

To add a topic, add it to the spine, then write its content. Do not invent structure inside a page.

## Content conventions

Module deep dives live as markdown in `apps/site/src/content/<id>.md`, named by the module id. Journeys live in `apps/site/src/content/journeys/<slug>.md`, and their drill-downs in `apps/site/src/content/journeys/<journey>/<concept>.md`. The two gated modules are the exception: their markdown lives in `apps/site/src/private/<id>.md`, outside the glob the client build imports, so their text is not shipped in any build output or client chunk. The Worker bundles that markdown and serves it from `/api/gated/<track>/<slug>`. Each opens with front-matter carrying its provenance:

```yaml
---
status: built              # built or planned, matching the spine
last_reviewed: 2026-12-01  # the date the prose was last checked
diagram: true              # whether the body carries figures
references:
  - Author, Title
---
```

The parser is `apps/site/src/lib/frontmatter.ts` and it is tested. A module marked `built` in the spine must have content whose front-matter `status` matches, with a `last_reviewed` date and at least one reference; `apps/site/src/lib/content.test.ts` enforces this.

Three conventions are built into the pipeline in `apps/site/src/lib/content.ts`, and all are expected:

- **Plain-terms callout.** Wrap a short plain-English framing in `:::plain[In plain terms]` ... `:::`. It renders as an aside near the top.
- **Inline terms.** Write `[[term]]` or `[[term|shown text]]` to turn a word into a dotted popover with a definition from `apps/site/src/lib/glossary.ts`. Add a missing term to the glossary rather than inlining an explanation; a term with no entry renders as plain text.
- **Figures.** `:::figure[slug]` on its own line places a custom figure in the prose, chosen by slug.

## The figure system: one engine, three kinds

Every diagram in the site is one of three things. Pick the right one; do not reach for a new library.

- **Svelte Flow** for anything that is a graph or a block diagram. One shared engine lives in `apps/site/src/lib/components/flow/`: build a `FlowGraph` (`groups`, `nodes`, `edges`) and render `<FlowDiagram {graph} />`, which gives pan, zoom, a minimap, and fullscreen. It is client-only (it measures nodes to lay them out), so it renders a static outline until hydration, and an interactive diagram can pass a `highlight` array to light a node. Journey diagrams and the concept map (`apps/site/src/lib/components/map/MapFlow.svelte`) are built on it.
- **Layerchart** for anything that is a chart: lines, bars, distributions. Import `LineChart` or `BarChart` and pass `data`, `x`, `y`, `series`, and site colours (`var(--chart-1)`..`var(--chart-8)`). It prerenders fine. When a value spans orders of magnitude, plot `log10` and label the axis, since layerchart here has no log scale.
- **Hand-drawn SVG** only where a diagram is genuinely a drawing: timing waveforms, gate schematics, bit fields, signal plots, and small interactive simulators.

Register every figure slug in `apps/site/src/lib/components/figures/index.ts`, and read two existing figures before writing a new one to match the style (Svelte 5 runes, scoped styles, palette CSS vars). The palette is in `apps/site/src/app.css`.

## Motion

Motion is quiet and purposeful, and is cancelled under `prefers-reduced-motion` (see `app.css`). Pages cross-fade on navigation (View Transitions API plus a Svelte fade in `+layout.svelte`), figures and cards rise in on load, links and buttons ease their colour, and Svelte Flow nodes and edges fade as the graph changes. Add motion sparingly and in the same register.

## Writing rules (every user-facing string)

All text a person can read (page prose, chart labels, empty states, errors) must read as human-written. Follow the `human-writing` skill.

- **No em dashes.** Use commas, colons, parentheses, or a period. En dashes are fine only in numeric ranges (e.g. `4:55–5:05`). This applies to code comments too.
- **No AI tells.** No hype (thrilled, revolutionary, seamless, unlock, empower), no hedging filler, no generic transitions, no buzzwords. Be specific and plain.
- **Mono is for data, never for prose.** Hex, addresses, timings, and code read in mono; sentences do not.
- **Generated content counts.** Any prompt or text that produces user-visible output must carry these rules.

Before committing, grep the source for the em dash character and confirm there are none.

## Testing philosophy: test the core, not the surface

A small, sharp suite beats a large, clunky one. Tests protect behaviour that could regress and is hard to catch by hand, not a number.

- **Add a test only when it protects real behaviour.** In this repo that means the curriculum invariants, the front-matter and content transforms, and the pure geometry or math behind a visualization (a waveform path, a boolean minimiser).
- **Never write tests to write tests.** No tests that mirror the implementation, snapshot markup, or cover trivial getters.
- **Prefer pure functions.** Keep decision logic pure and I/O-free so it is cheap to test.
- **A bug fix gets exactly one regression test**, the one that would have caught it.

Test files are colocated as `*.test.ts` next to the code they cover.

## Labs

Each lab is self-contained under `labs/<id>-<short>/<language>/`, with `README.md`, `rust/` (Cargo project), and `python/` (module, test, demo). The spine's `lab` field names the directory. Labs exist to be written and understood by a person, in that order. Correctness is shown by tests, mechanism by comments that explain the why, not the what.

- **Rust** builds with `cargo test`. **C++ is planned** and not yet written.
- **Python** has no dependencies and runs with `python3 demo.py`; the tests import nothing beyond the standard library and run standalone or under pytest.
- `cargo` is not installed in every environment, so a Rust lab may be written but unrun; say so rather than claiming it passes. The Python twins are the verified ones.

## Workflow

- **Work in an isolated worktree, not the shared checkout.** Use `git worktree add` or an Agent Manager session. `git worktree list` shows what is checked out where.
- **Stage only the files you changed.** `git add <path>`, never a blanket `git add -A` or `git commit -a`.
- Keep changes single-purpose and write commit messages that say what changed and why.
- **Branch to PR to a green CI gate, then merge.** CI is `.github/workflows/ci.yml`: checks (install, typecheck, test, build) run on every PR and on `main`; the labs run on `main` only; and a deploy job ships to the Worker after both pass. Never merge on a red gate.
- **PR titles** are a plain description of the change in sentence case, with no conventional-commit prefix (`(feat)`, `fix:` and the like). "Move the settings link into the avatar menu", not "fix(ui): menu". The same goes for commit titles.
- **Docs and research merge immediately.** A PR that only changes documentation or research prose (the `docs/` folder) does not wait on the CI gate; merge it as soon as it reads right.
- **Never commit secrets.** Local config stays gitignored. The deploy token lives only in the repository secret `CLOUDFLARE_API_TOKEN`, never in the tree.

## Pull requests and CodeRabbit

CodeRabbit reviews every pull request. Every comment is resolved before the PR merges, however it was raised, whether the work was yours or a subagent's. Never merge with an open, unresolved thread.

- **Fix every finding.** Read each comment and make the change it asks for. Take a suggested diff verbatim when one is offered and it holds up. If a finding needs a design call, make the call and fix it. Nothing is backlogged and nothing is left open.
- **Resolve the thread.** After the fix is pushed, reply on the thread that it is fixed so it is not left open.
- **Re-review until clean.** CodeRabbit re-reviews on push. Keep fixing and pushing until a review pass leaves no unresolved comment, then merge on a green CI gate.
- **Release blockers first.** A finding that would ship a security hole, data loss, or a broken build or auth path is fixed before anything else.
- **Delegated work is held to the same bar.** A subagent resolves its own CodeRabbit comments before it finishes, and the coordinator does not merge until they are resolved.
- **Auto-pause is off** in `.coderabbit.yaml`, so a branch with many commits still gets reviewed. If a review is paused anyway, resume it with `@coderabbitai review` and carry on.
- **Never wait for CodeRabbit quota.** On the free plan it reviews only a few times an hour, and it skips a repo under 10 stars entirely. Trigger it once. If it is rate-limited, paused, or skipping, do not wait and do not retry: the coordinator reviews the diff directly and the work proceeds. An unavailable review is not a gate, and a subagent that hits this reports it and finishes rather than sitting on it.

## Delegation

Independent, parallelizable work can be split across subagents, one module or track each, in its own worktree, with a brief that starts with a research step, requires verification, and ends by opening a PR. The Agent Manager is workspace-scoped; check it targets this repo before relying on it. When two workers touch the same shared files (`tracks.ts`, `glossary.ts`, `figures/index.ts`), merge those by hand.

## Known gaps / roadmap

- 7.6: the Sandbox and TraceMap primitives, and a pass so every module has at least one interactive figure.
- A content review of modules 42 to 56 and the six newer designs (the 09 to 41 pass is done).
- More chart motion, and app tests for journeys and concepts.
