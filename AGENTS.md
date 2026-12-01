# AGENTS.md

Guidance for AI agents and humans working in this repo. Keep changes small, verified, and consistent with what is here.

**Read first.** [README.md](./README.md) for the shape of the project and [docs/curriculum.md](./docs/curriculum.md) for the ordered spine. The curriculum is the source of truth for what exists; the site renders it, it does not invent it.

## Commands

```bash
pnpm install
pnpm dev          # site on :5173
pnpm typecheck    # tsc + svelte-check across all packages
pnpm test         # vitest, packages/curriculum and apps/site
pnpm build        # static build of the site
pnpm preview      # serve the built site on :4173
```

Scope a command to one package with `pnpm --filter @m2m/curriculum <script>`.

## The curriculum is data, not prose scattered in pages

The spine lives in `packages/curriculum/src/tracks.ts` as typed data: ordered tracks, each with ordered modules, each module carrying its id, title, summary, level, lab languages, and its quant lens. The site builds nav, the concept map, and progress from that data. To add a topic, add it to the spine, not to a one-off page.

Content for each module lives as markdown in `apps/site/src/content/<id>.md`, named by the module id. Interactive charts for a module are Svelte components under `apps/site/src/lib/components/viz/`, imported by the module page and keyed by id. The radial concept map at `/map` is generated from the spine by `apps/site/src/lib/viz/mindmap.ts`, so it cannot drift from the curriculum.

## Content conventions

Each deep dive opens with front-matter carrying its provenance, not its structure (the spine holds the structure):

```yaml
---
status: built              # built or planned, matching the spine
last_reviewed: 2026-12-01  # the date the prose was last checked
diagram: true              # whether the body carries mermaid diagrams
references:
  - Author, Title
---
```

The parser is `apps/site/src/lib/frontmatter.ts` and it is tested. A module marked `built` in the spine must have content whose front-matter `status` matches, with a `last_reviewed` date and at least one reference; the test in `apps/site/src/lib/content.test.ts` enforces this.

Diagrams are fenced ` ```mermaid ` blocks. `apps/site/src/lib/content.ts` turns them into `<div class="mermaid">`, `apps/site/src/lib/mermaid.ts` draws them on the client in the site palette, and `apps/site/static/diagram-zoom.js` upgrades each one into a pannable, zoomable, fullscreen viewer. A deep dive should explain a mechanism in prose first, then show it as a diagram, then (where one exists) as an interactive chart.

Two readability conventions are built into the same pipeline, and both are expected in every module:

- **Plain-terms callout.** Wrap a short plain-English framing in `:::plain[In plain terms]` ... `:::`. It renders as an aside near the top of a deep dive.
- **Inline terms.** Write `[[term]]` (or `[[term|shown text]]`) to turn a word into a dotted popover with a definition from `apps/site/src/lib/glossary.ts`. Add a missing term to the glossary rather than inlining an explanation. An unknown term simply renders as plain text.

Aim for depth and breadth of visuals: most concepts deserve at least one diagram, and the ones with a mechanism worth playing with deserve an interactive chart under `apps/site/src/lib/components/viz/`.

- **Figures.** `:::figure[slug]` on its own line places a custom figure from `apps/site/src/lib/components/figures` in the prose. These are the real charts: hand-drawn SVG or layerchart in the site palette. Use mermaid for a quick flow sketch, and a figure when the mechanism deserves a deliberate diagram or an interactive chart.

## Writing rules (every user-facing string)

All text a person can read (page prose, chart labels, empty states, errors) must read as human-written. Follow the `human-writing` skill.

- **No em dashes.** Use commas, colons, parentheses, or a period. En dashes are fine only in numeric ranges (e.g. `4:55–5:05`). This applies to code comments too.
- **No AI tells.** No hype (thrilled, revolutionary, seamless, unlock, empower), no hedging filler, no generic transitions, no buzzwords. Be specific and plain.
- **Mono is for data, never for prose.** Hex, addresses, timings, and code read in mono; sentences do not.
- **Generated content counts.** Any prompt or text that produces user-visible output must carry these rules.

Before committing, grep the source for the em dash character and confirm there are none.

## Testing philosophy: test the core, not the surface

A small, sharp suite beats a large, clunky one. Tests protect behaviour that could regress and is hard to catch by hand, not a number.

- **Add a test only when it protects real behaviour.** In this repo that means: the curriculum invariants (ordering, unique ids, every module has a lens), and the pure geometry or math behind a visualization (a waveform path, a cache index calculation, a scaling function).
- **Never write tests to write tests.** No tests that mirror the implementation, snapshot markup, or cover trivial getters.
- **Prefer pure functions.** Keep decision logic pure and I/O-free so it is cheap to test.
- **A bug fix gets exactly one regression test**, the one that would have caught it.

Test files are colocated as `*.test.ts` next to the code they cover.

## Workflow

- **Work in an isolated worktree, not the shared checkout.** Use `git worktree add` or an Agent Manager session. `git worktree list` shows what is checked out where.
- **Stage only the files you changed.** `git add <path>`, never a blanket `git add -A` or `git commit -a`.
- Keep changes single-purpose and commit messages that say what changed and why.
- **Never commit secrets.** Labs may need local config; keep it gitignored.

## Labs

Each lab is self-contained under `labs/<module-id>/<language>/` and builds and tests on its own toolchain (`cargo test`, `cmake --build`, `pytest`). Labs exist to be written and understood by a person, in that order. Correctness is shown by tests, mechanism by comments that explain the why and not the what.
