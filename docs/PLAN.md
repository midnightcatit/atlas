# PLAN.md

The exhaustive plan for this repo, written so it survives a loss of context. If you are an
agent picking this up cold: read this file, then `AGENTS.md`, then `docs/curriculum.md`. This
document is the source of truth for what we are building and what is left.

## 1. The north star

A personal, exhaustive atlas of computer science and software engineering, from a transistor to
a distributed system and the cloud, that gives a reader the **complete mental model** so they
can understand and build almost anything, and walk into a system design interview with nothing
hidden from them.

The reader this is for: someone technically strong but without the inherited "how it all fits"
model, who can blend in and get by but wants the connective tissue that makes the field feel
obvious. The diagnosis is that the missing piece is not facts but the small set of **invariants,
trade-offs, and the reasoning method** that generate the facts, plus the map that shows how the
parts relate. This repo exists to make that explicit.

## 2. The shape of the site

Four modes, and they fit together:

- **The spine.** Modules in dependency order, from the ground up. Depth.
- **The journeys.** A request followed from electricity to screen through a real system, with a
  drill-down page per component. Breadth.
- **System design.** Classic design problems worked the way a senior engineer would, with the
  repeatable method applied. Reasoning.
- **Build it.** Guided end-to-end projects that produce a running thing. Practice.
- **Foundations of the field.** The rules the other four rest on: the numbers, the trade-offs,
  the stack, the reasoning method, and a master pipeline. The connective layer.
- **The atlas.** Every concept, one line, linked, with cloud equivalents. Nothing hidden, and
  searchable.

## 3. The four conventions every piece of content follows

1. **Dual register.** Every module is written twice: a plain-terms read and a technical read,
   toggleable. The `:::plain[In plain terms]` callout is the seed of this, grown into a full
   second register.
2. **Evidence-based study.** Retrieval practice (self-check questions with hidden answers),
   spacing (a review queue), interleaving (the atlas and cross-links), dual coding (a visual
   with every concept), elaboration (the "why" of each mechanism), and concrete examples (the
   labs, the projects, the "where you meet this" blocks).
3. **Visual and interactive.** Every module has at least one figure, and at least one that is
   interactive or animated, drawn from a small set of reusable primitives (section 6).
4. **Relate it to the world.** Every concept carries a "where you meet this" anchor: a number, an
   everyday experience, or a named system, plus one elaboration question.

## 4. Writing rules (all user-facing text)

Human-written, no em dashes, no AI tells, mono for data never prose, specifics over adjectives.
The `human-writing` skill is the reference. Generated content (coach text, summaries) carries the
same rules. This is enforced by grep before every commit.

## 5. The full inventory

### 5.1 The spine today (78 modules, tracks 0 to 9)

- **Track 0 On-ramp (00 to 05):** what a computer does, what a program is, memory, networks,
  servers, and latency. Six short modules, plain words and real numbers, no code. Built.
- **Track 1 Foundations (06 to 14):** bits and gates, combinational logic, sequential logic,
  arithmetic, ISA, microarchitecture, memory hierarchy, virtual memory, storage and I/O. Built,
  with C++, Rust, and Python labs.
- **Track 2 Systems (15 to 21):** OS, concurrency and the memory model, systems programming,
  networking, kernel bypass, compilers and runtimes, performance engineering. Built.
- **Track 3 Low-latency (22 to 26):** measuring time, lock-free ring buffer, NUMA and memory
  pools, hardware acceleration, the trading path. Built.
- **Track 4 Quant (27 to 31):** probability and stochastic processes, numerical methods, market
  microstructure, matching engines, backtesting and execution. Built.
- **Track 5 The physical world (32 to 37):** radio and signals, ethernet and the PHY, WiFi,
  Bluetooth, cellular, GPS and positioning. Built.
- **Track 6 Software engineering (38 to 47):** algorithms and data structures, complexity,
  software design, testing and correctness, version control and builds, databases, distributed
  systems, security and cryptography, web and APIs, operating a service. Built.
- **Track 7 Cloud foundations (48 to 57):** the cloud model, compute, storage, cloud networking,
  managed data, messaging and streaming, identity and secrets, observability and operations,
  reliability and disaster recovery, and cost. Built.
- **Track 8 Foundations of the field (58 to 62):** the numbers, the trade-offs, the abstraction
  stack, the reasoning method, the master pipeline. Built.
- **Track 9 Runtimes and accelerators (63 to 77):** the runtime work, the compiler and the runtime,
  XLA and HLO, PJRT, buffers and the C API, execution and shapes, sharding and collectives, two
  backends, the runtime underneath, counters and instrumentation, shedding and tuning, defend your
  work, the stack underneath (build and version control; clusters, monitoring, and storage), and
  the interview drill. Built.

### 5.2 The journeys (4, with 22 drill-downs)

- **SaaS:** load balancer, app server, Redis cache, database, queue, auth service, search,
  observability.
- **Quant:** matching engine, feed handler, order gateway, colocation, data pipeline.
- **Inference:** API gateway, vector store, GPU serving, prompt cache, evaluation.
- **Click:** browser event, network request, server process, database page.

Each journey has a stack diagram, a request sequence, a where-the-time-goes chart, and a
Svelte Flow architecture diagram.

### 5.3 System design (116: 48 products, 32 components, 36 patterns)

Rate limiter, news feed, chat, metrics pipeline, payment system, search. Each is a full
whiteboard answer. Planned additions in section 7.8.

### 5.4 Build it (5 projects)

URL shortener, key-value store, tiny compiler, matching engine, inference service. Guides today;
runnable starters are a gap (section 7.9).

### 5.5 Foundations of the field (the connective layer) — BUILT (58 to 62)

The connective layer is built: 58 (the numbers), 59 to 62 (the trade-offs, the
abstraction stack, the reasoning method, the master pipeline). Section 7.1 has the
spec and the small remainder.

### 5.6 Cloud foundations — BUILT (48 to 57)

Ten provider-agnostic modules, each with an equivalents table (AWS, GCP,
Cloudflare, Azure). Section 7.2 has the spec.

## 6. The interactive primitives

A small library under `apps/site/src/lib/components/interactive/`. Built so far:

- **SliderCurve.** A parameter drives curves with live readouts and a Race button.
- **Racer.** Agents cross a distance at different speeds.
- **TimelineStepper.** Play, pause, step through a sequence.
- **Spatial animation.** A mechanism drawn in space and time (a clock cycle as a length).

Planned:

- **Sandbox.** A perturbable simulation with counters and a verdict (a rate limiter you flood, a
  cache you resize, a quorum you break).
- **TraceMap.** A driven graph (expand, filter, trace a path) built on the Svelte Flow engine.

Rules: every interactive is keyboard-controllable, has play and pause, and under
`prefers-reduced-motion` shows the end state as a static frame with the same readout and a text
description. An animation is an enhancement of a figure that already works as a figure.

Two flagship demos exist (Big O, speed of light) on `/lab`. `/lab` is a preview, not in the nav.

## 7. The workstreams (exhaustive)

Each has a status and a definition of done. This is the list of what is left.

### 7.1 Foundations of the field (the connective layer) — DONE (58 to 62 built)

The rules the whole site rests on. A new section (or track) with:

- **The numbers.** The latency and throughput table (register, cache, DRAM, SSD, network, the
  speed of light), each with an interactive (a racer, a slider). Where you meet this.
- **The trade-offs.** Consistency versus availability (CAP and PACELC), latency versus throughput
  (Little's law), cost versus durability, area versus depth, each with a figure and a "which do
  you give up" exercise.
- **The abstraction stack.** What each layer hides and what it costs, from electricity to a
  distributed system, as one figure, linked to the modules.
- **The reasoning method.** A repeatable way to answer any design question: requirements,
  back-of-envelope, API, data model, scaling, failure modes, trade-offs. Worked once in full.
- **The master pipeline.** One linear view of the whole field, so nothing is unmapped.

Done when: the five pages exist, each with at least one interactive, linked into the atlas, and
the reasoning method is applied in every system design.

### 7.2 Cloud foundations track (10 modules) — DONE (48 to 57 built)

Provider-agnostic concepts, each with an equivalents table (AWS, GCP, Cloudflare, Azure):

1. The cloud model: regions, AZs, tenancy, control versus data plane, shared responsibility.
2. Compute: VMs, containers, serverless, when each.
3. Storage: object, block, file; durability versus availability; tiers.
4. Cloud networking: VPCs, subnets, load balancers, DNS, CDN, private connectivity.
5. Managed data: relational, key-value, document, wide-column, warehouse, cache, search.
6. Messaging and streaming: queues, pub/sub, event buses, streams.
7. Identity and secrets: IAM, roles, service accounts, secret stores.
8. Observability and ops: logging, metrics, tracing, config, on-call.
9. Reliability: multi-AZ, backups, DR, SLOs.
10. Cost: the pricing models and how they shape design.

Done when: ten modules built (content, figures, glossary, lab), each with an equivalents table,
and the atlas lists every concept with its equivalents.

### 7.3 Design system, level two — DONE

Adopted the study site's token and motion structure in our CSS: semantic aliases
(`surface`/`ink`/`line`/`accent`), a motion vocabulary (`anim-rise`, `.stagger`, `pop-in`), a skip
link, a high-contrast pass. Still to add:

- A small inline SVG **icon set** (module, track, journey, design, project, cloud kinds).
- A header **search** (feeds 7.7).
- A component pass: cards, chips, tabs, callouts, the interactive chrome, all tokenised.
- A contrast audit in both themes.

Done when: a component library exists under `components/ui/`, every page uses it, and both themes
pass a contrast check.

### 7.4 Dual register on every module — DONE (Full read and In a hurry, remembered across visits)

Every module gets a plain-terms read and a technical read, toggleable, with the plain read first
by default. The `:::plain` callout becomes the top of the plain read.

Done when: every module has both registers and the toggle, and the plain read is a complete
standalone read.

### 7.5 Study mechanics — DONE

- **Retrieval.** Self-check questions at the end of every module (and journey and design),
  answers hidden until revealed, with a small "did you get it" mark.
- **Spacing.** A review queue: marked modules resurface after a delay. Local storage is fine.
- **Interleaving.** The atlas and cross-links mix topics; drills mix problems.

Done when: every module has questions, the queue exists and works, and drills exist for the
quantitative tracks.

### 7.6 Interactivity and animation — DONE (Sandbox and TraceMap primitives; every module has an interactive figure)

The diagram engine is unified: the concept map, the journeys, and every figure now draw on the
ported study-guide engine (Svelte Flow plus an ELK worker), with typed nodes, colored arrows, a
direction toggle, hover focus, and fullscreen. Still to do: Sandbox and TraceMap; and every
module's figures upgraded so at least one is interactive or animated, drawn from the primitives.

Done when: every module has at least one interactive/animated figure, and the primitives cover
the five shapes.

### 7.7 The atlas plus search — DONE

- One page listing every named thing on the site, one line each: the modules track by track,
  all 813 glossary terms, the journeys, the system designs, and the projects, each linked.
- Search over it client-side, with a header box in the rail and a `/` shortcut. Module entries
  also match on their quant lens, so a term the deep dive discusses finds its module.
- Remaining nicety: cloud equivalents inline on the atlas rows (the equivalents tables still live
  in the cloud module pages).

### 7.8 System design expansion — DONE (48 products, 32 components, 36 patterns, see 7.16)

More worked designs (consistent hashing, unique ID generator, web crawler, notification service,
autocomplete, YouTube, Drive, from Alex Xu's list; replication and partitioning from DDIA), each
applying the reasoning method and linking to the cloud primitives.

Done when: at least twelve designs exist and each uses the method.

### 7.9 Build it: runnable starters — DONE (a starter for each of the five projects)

Each project gets a starter directory under `projects/<slug>/` with a minimal runnable skeleton
and a test, matching its guide.

Done when: every project has a starter that builds and runs.

### 7.10 Content review pass — DONE (15 to 47, then 48 to 62 and the newer designs)

Read every subagent-built module (15 to 47) for accuracy, voice, and figure correctness. Fix what
is wrong.

Done when: every built module has been read and either fixed or confirmed.

### 7.11 Labs — DONE (C++ for 27 to 47; pnpm labs runs every lab, 156 green)

Rust and Python for all 42; C++ for 06 to 26. Still to do: C++ for 27 to 47; and a way to run the
Rust and C++ labs (a local script and, eventually, CI).

Done when: every module has C++, Rust, and Python labs that build, and a script runs them all.

### 7.12 CI and deploy — DONE (CI gate; Cloudflare Worker live at atlas.midnightcatit.com)

CI lives in `.github/workflows/ci.yml`: the checks (install, typecheck, test, build) run on every
pull request and on `main`, the labs run on `main`, and a deploy to the Cloudflare Worker runs
after both pass. The study site is a Cloudflare **Worker** (not Pages), so the deploy target is a
Worker with static assets, same shape.

### 7.13 The earlier gaps — DONE (mobile drawer, touch popovers, map text alternative, focus and skip link)

- A **404 page** (`adapter-static` has no fallback). DONE for client-side navigation; the host
  still has no fallback file for a direct hit on an unknown URL, because adapter-static only
  emits a 404 page when prerendering encounters one.
- A **glossary index** page (700+ terms exist only as popovers). DONE.
- **Mobile polish**: the rail as a drawer; term popovers on touch.
- **Accessibility audit**: keyboard traversal in Svelte Flow; contrast; focus order.

### 7.14 The concept map as a relationship graph — DONE

The map is on the ported study-guide engine: labeled edges, kind-colored card nodes, a detail
panel, hover focus, the minimap hidden until fullscreen, and the course → track drill-down. The
engine is shared with the journeys and every figure.

- **Labeled edges.** An edge carries meaning ("builds on", "leads to"), not just "belongs to".
- **A hierarchy with drill-down.** The course, then a track, then a module's page, opened by clicking a node.
- **A detail panel.** Clicking a node opens a panel with the concept, its note, and its links.
- **A concept-map look.** Kind-colored card nodes and labeled edges, a quieter background, and the minimap only in fullscreen.
- **Fullscreen and re-fit.** The Fullscreen API (with a fixed-overlay fallback), re-laying out and re-fitting on entry and exit.

**Making the map earn its place (2026-12-26).** A map earns its place only if it shows change over
time, causality, or a trade-off; a graph whose edges only mean "belongs to" is demoted or replaced.
Applied here:

- **Edges from the data, not the list.** A track is now drawn from its modules' declared
  prerequisites (an arrow from the module a reader must finish to the one that builds on it), and
  the course is drawn the same way at the level of tracks. The software track branches: 39 and 43
  both build on 38, and 40 builds on 38 and 39, which a flat list could not show. A module that
  names no prerequisite inside its track gets one "leads to" edge, so the reading order survives.
- **Labels on every arrow.** The concept map draws each edge's relationship, so the arrows read as
  meaning rather than as decoration to hover.
- **Demoted to an orientation aid.** `/map` is framed as a place to get your bearings, not a track
  to read; it leads with a route into the material and its rail entry moved to the foot of the list.
- **Module 38's graph figure is now a process.** `graph-search` is a steppable walk of one graph
  under two traversals (breadth-first and depth-first), so it shows the order change rather than
  sitting as an unlabeled tree.

### 7.15 UX and design-system overhaul — DONE (first pass)

Elevate the whole site's layout, typography, and components so it uses the width
and reads like a well-set technical document.

Done so far:
- A fluid type scale and spacing tokens in one place.
- Badges, pills, and a quiet animated info button as shared components.
- The module page reworked: a measured reading column with a supporting rail (a
  datasheet "at a glance" spec box and the "where this bites" lens), figures
  spanning both columns, a display-size title, and a badge row.
- The background grid softened into a substrate that fades toward the edges.

Still to do:
- Apply the same layout and type treatment to the home, start, journeys, designs,
  build, and map pages.
- A figure-by-figure pass so no label, axis, or line clashes (two fixed; more to
  check across the 60+ figures).
- Wire the info button where a short explanation helps, and give every control a
  consistent hover, focus, and press affordance.

Done when: every page uses the tokens and the shared components, and a read of any
page shows no clash, no wasted width, and a clear visual hierarchy.


### 7.16 System design overhaul — DONE

The design section is verbose and the diagram is a figure rather than the design. Rework it
after Hello Interview's delivery framework, in our own visual language (their diagrams are
Excalidraw; we use the datasheet look). The same page pattern then applies to the journeys,
the concept map and the atlas: one graph-page shape across the site.

**Three kinds of design page, one template.**
- Product design: a whole system (bitly, news feed, chat, YouTube, Uber, payment, ticketmaster, top-k, job scheduler, proximity, maps, drive, object store, crawler, metrics, ad click, price tracker, docs, flash sale, and the rest of the Xu and Hello Interview lists). About 40.
- Component design: what a product page hand-waves. Redis-like cache, Kafka-like log and queue, relational store, key-value store, wide-column store, document store, search index, object store, CDN, load balancer and API gateway, coordination service, distributed counter and id service, stream processor, batch engine, OLAP warehouse, time-series store, change data capture, workflow engine, vector database, feature store, secret manager and identity, service mesh, scheduler and orchestrator. About 26. Drawn from DDIA's primitives and Xu's building blocks.
- Pattern: cross-cutting ideas, not nodes. Replication, partitioning, transactions and isolation, consensus, consistency models, idempotency, exactly-once, backpressure, sagas and two-phase commit, caching strategies, rate limiting, consistent hashing, LSM against B-tree, CAP and PACELC. About 15 now, and expected to grow well past that once the field is swept (event sourcing, CQRS, outbox, circuit breaker, bulkhead, retry and backoff, cache stampede and hot keys, read replicas, multi-region, failover and disaster recovery, canary and blue-green, load shedding). Patterns are the cheapest pages and the most reused.

Sources: Kleppmann (DDIA) for the primitives and patterns, Alex Xu for the building blocks and product designs, Hello Interview and the wider field for anything they miss. The bar is exhaustiveness: if the field teaches it and a serious engineer needs it, it is in the list. Cracking the Coding Interview is a DSA source, not a system design one.

**Two research passes, both on the critical path.**
- `docs/research/system-design-taxonomy.md`: the definitive, cross-checked list, one line of what-it-is and why-it-matters each, ending in final counts. Gates the content batches.
- `docs/research/catalogue-ux.md`: faceted browsing, master-detail, virtualization, keyboard, progressive disclosure, learning paths, with sources, ending in a spec for `/design`. Gates the browse workspace.

**The design page.**
- The map is the hero, on the ported engine: shape by role (service, store, cache, queue, client), the interface on the edge (`POST /urls`), the node's responsibilities inside it, the data model as an annotation beside the store, one simple map per requirement and one dense final design. Rendered in the house look, not hand-drawn.
- Two registers: the long version by default, "In a hurry" behind a toggle (reuse the module register).
- The spine: requirements (core, plus below the line), core entities, API, high-level per requirement, deep dives, final design.
- Deep dives are both a ladder and a table. Rungs are Know this, Go deeper, Production detail, each carrying a seniority chip (mid, senior, staff).
- A component node drills to that component's own design, same URL shape with a component badge, with a breadcrumb back, "used by" backlinks derived from the product pages, and a TraceMap play that walks the request path and lights nodes in order.

**Three anchors on every design.** Where this runs (the real systems and the provider names), Explain it in five sentences (a self-test that feeds the review queue), and The failure that happens in production (the real-world bite, not the happy path).

**The learning goal, and what it forces.** The reader this is for is the one who was never handed the mental model: the fog, the "common sense" gap, the feeling that everyone else just gets it. That makes four things non-negotiable.
- Fog is a working-memory problem, so one idea per panel, the map first, never a wall. Digestibility is **checked in CI**: a script fails when a spine panel crosses its word budget.
- Real-world distance closes by naming the thing the reader has heard of: components name Redis, Kafka, S3; products name the product; Where this runs carries the provider names. The drill-down is the bridge from a system you understand to the component you did not.
- The common-sense gap is a decision gap, so the Bad and Good and Great ladders are the teaching device, with the honest table underneath.
- Attention is active: retrieval already exists (the review queue) and the pages feed it, and TraceMap play makes the map active too.

**The index is a browse workspace, not a list.** Content must not own the page scroll. `/design` gets three modes over one catalogue:
- Catalogue: a facet rail (kind, domain, difficulty, uses X), compact one-line rows, search, and the list scrolling in its own pane.
- Master-detail: selecting a row shows that design's map and spine in the main pane on the same page, keyboard first (j/k, enter, escape).
- Graph: the dependency map (designs as nodes, uses edges); clicking selects in master-detail, drilling a component opens its graph.
- A learning-order rail (entry, mid, senior) sits above the catalogue.

**Data model.** `designs.ts` gains `kind`, `domain`, `difficulty`, `components[]`, `patterns[]`, `levels` (the three rungs with a seniority tag), `anchors` (the three), and `graph` (typed nodes and edges with drill targets). The atlas, the design index, the review queue and the dependency map all read that one source.

**Sequencing.**
1. Template, data model, and two pilots (one product, one component) with the drill working end to end. Done.
2. The browse workspace with those pilots, after the UX research. Done.
3. Content: migrate the twelve, add the component library, then the patterns, then the remaining product designs, all through PRs on the CI gate with CodeRabbit resolved, sized by the taxonomy research. Done: 48 products, 32 components, 36 patterns, 116 design pages, every one on the new template.
4. Backlinks, breadcrumbs, the dependency map, TraceMap play. The link layer is done: a "Used by" backlink panel on every component and pattern page, and a "Part of" breadcrumb with a back link on every component page. The dependency map ships as the browse graph mode. TraceMap play on the design map is the one piece left in this step.
5. Teach the atlas, the design index and the review queue to read the new fields. In progress.

Two consequences accepted with the split:
- The old `/design/replication-and-partitioning` URL now 404s. The taxonomy split it into
  `replication` and `partitioning`, and no redirect is kept, so an old link to the combined page
  lands on the 404 page.
- The `consistent-hashing` section anchors changed when the page moved onto the new template.
  The old `#the-api`, `#the-data-model`, and `#the-high-level-design` are gone, replaced by
  `#requirements`, `#core-entities`, `#high-level-design`, `#deep-dives`, and `#final-design`, so
  an old deep link to a section lands at the top of the page instead.

Done when: a reader can browse the catalogue without the page becoming a wall, open any design as a map, drill into every component that design hand-waves, and see which designs use a component.


**Landed.**

- The map is the hero of every design page, with node shapes by role, the interface on the edge, the
  responsibilities inside the node, a data-model annotation, and one map per requirement plus a final one.
- Two registers, long by default and In a hurry behind the toggle, spine panels under 120 words enforced
  by check:design-lengths in CI.
- Deep dives as a ladder (Know this, Go deeper, Production detail) each with a seniority chip, plus the table.
- Three anchors on every design: Where this runs, Explain it in five sentences, The failure that happens
  in production.
- 116 designs on the template: 48 products, 32 components, 36 patterns, all cross-referenced (129 drill
  references and 129 component and 104 pattern references all resolve).
- Component nodes drill to their own design, breadcrumbs and a Used by panel carry the way back, and a play
  control walks the map in flow order.
- /design is the faceted browse workspace: three modes, five counted facets (kind, domain, difficulty, uses,
  patterns), master-detail with the list scrolling in its own pane, the full keyboard map, URL state, and one
  pane on mobile.
- The atlas groups designs by kind and its search reaches a design through its components and patterns; the
  design index rows carry kind, domain, difficulty and uses N.

**Known, accepted.**

- The old /design/replication-and-partitioning URL 404s: the taxonomy splits it into replication and
  partitioning. Consistent hashing section anchors changed with the new template.
- The design browse page lazy-loads the content module on first selection rather than per design, so the
  shared content chunk still arrives on the first detail view. A per-design loader needs loadDesign and
  loadDesignPanels to become async, which reaches the design and review loaders.
- Every design carries a self-check, and the review index picks it up with no code change: the queue
  holds 345 items, 116 of them from designs. The 36 patterns carry a quiz beside the check, so a
  pattern is tested by recall and by recognition. The products and components carry the check alone;
  a quiz for them is the follow-up.

### 7.17 The runtime section: the machine learning runtime stack (DONE, batches 1 to 3)

A new section that teaches the machine learning runtime stack from the ground up, for two readers:
the one relearning it as a beginner (can call the framework, cannot yet say what sits between the
code and the silicon) and the one preparing to defend the work in an interview. It is a case study
of one open stack, so it teaches concepts and not a career, and it uses public sources only. No
employer document, script, screenshot, metric, or internal system name appears in the section or in
this plan; the work itself is described only at public resume-bullet level.

**Where it sits.** The spec placed this material beside `/design` as its own area. It is implemented
instead as a track in the spine, after the existing tracks, so the module mechanism carries it: the
register toggle, the self-checks, the review queue, the atlas, the concept map, and the rail all
work for free. The track is `runtime`, titled Runtimes and accelerators. This is a deliberate
change from the spec's W1, and the reason is the reuse: a parallel area would have re-implemented
what a track already gets.

**The thirteen pages (from the spec).**
- `/runtime` overview: why the section exists, how to read it, and the claims spine as a table.
- `compilers-and-runtimes`: program, graph, compiler, runtime.
- `xla-and-hlo`: XLA, HLO and StableHLO, passes, shape specialization.
- `pjrt-the-plugin-interface`: PJRT, plugins, PjRtClient.
- `buffers-and-the-c-api`: PjRtBuffer, the C API as a stable boundary, ABI and linking.
- `memory-and-transfer`: device memory, memory spaces, transfer, donation, external references.
- `execution-and-shapes`: execution and async, shape specialization in practice.
- `sharding-and-collectives`: sharding, collectives.
- `backends-tpu-and-gpu`: two accelerator models, and what stays the same across both.
- `tfrt-underneath`: TFRT, sessions, graph fusion, ahead-of-time.
- `instrumentation-and-counters`: counters, instrumentation, validating a pipeline.
- `shedding-and-tuning`: load tracking, scheduling and priority, tuning.
- `defend-your-work`: the claims spine as flashcards, claim, concept, one-line answer.

**The seven rungs** (the teaching order, beginner upward). 1 The ground floor: program, graph,
compiler, runtime. 2 XLA and its representation: XLA, HLO and StableHLO, compiler passes, shape
specialization. 3 The plugin boundary: PJRT, the plugin, PjRtClient, PjRtBuffer, the C API as a
stable boundary. 4 Memory and movement: device memory, memory spaces, transfer, donation, external
references. 5 Scale and hardware: execution, sharding, collectives, TPU against GPU. 6 Underneath
and around: TFRT, counters, instrumentation. 7 Performance: load tracking, tuning. Each rung is a
page, and the spine maps a work claim to the concept a reader needs to defend it.

**Batch plan.** Batches, each a PR on the CI gate with CodeRabbit resolved.
- **Batch 1 (done):** the first rungs as four modules in the new `runtime` track: 63
  `compiler-and-runtime`, 64 `xla-and-hlo`, 65 `pjrt-the-plugin-interface`, 66
  `buffers-and-the-c-api`. The buffers module folds in the spec's `memory-and-transfer` page, so
  device memory, memory spaces, transfer, donation, and external references land here with the C
  API and the buffer, which is the rung the resume leans on.
- **Batch 2 (done):** nine modules, ids 67 to 75, each with a figure and the module shape. The
  seven spec rungs: 67 `execution-and-shapes`, 68 `sharding-and-collectives`, 69
  `backends-tpu-and-gpu`, 70 `tfrt-underneath`, 71 `instrumentation-and-counters`, 72
  `shedding-and-tuning`, and 73 `defend-your-work` (the interview page). Plus two pages on the
  internal stack the work sat on, taught from public sources only: 74
  `the-stack-build-and-version-control` and 75 `the-stack-clusters-monitoring-and-storage`.
- **Batch 3 (done):** closes the interview-fluency gap with two new modules and a deepening, all
  from public sources. New at the top of the track: 63 `the-runtime-work`, the overview that tells
  the whole story in one pass (the problem the work was about, where the compiler ends and the
  runtime begins, how the modules fit together in order, and one honest line on the role). New at
  the end: 77 `interview-drill`, the rehearsal, where each question an interviewer asks has a short
  model answer and the public source beside it. Deepened in place: `buffers-and-the-c-api`, which
  now carries the C surface specifics in one page (the versioned struct of function pointers, a
  minor against a major version bump, ownership and lifetime across the boundary, and the transfer,
  donation, and external-reference paths). Opening a slot at id 63 for the overview shifted the
  existing runtime modules by one: `compiler-and-runtime` is now 64, `xla-and-hlo` 65,
  `pjrt-the-plugin-interface` 66, `buffers-and-the-c-api` 67, `execution-and-shapes` 68,
  `sharding-and-collectives` 69, `backends-tpu-and-gpu` 70, `tfrt-underneath` 71,
  `instrumentation-and-counters` 72, `shedding-and-tuning` 73, `defend-your-work` 74,
  `the-stack-build-and-version-control` 75, and `the-stack-clusters-monitoring-and-storage` 76.
  Slugs are unchanged, so no URL moved.
- **Remaining:** a pass that links the section into the spine wherever a foundation already
  exists (compilation, memory hierarchy, ILP) instead of repeating it.

**The internal-stack pages and their public sources.** Batch 2 adds two modules on the stack the
runtime sat on top of, all publicly documented and cited: the monorepo and the build system (the
CACM account of the single repository, and Bazel as the public form of Blaze), version control at
scale (Piper, and Copybara for the one-way mirror that is the teaching point that a public tree
trails an internal source of truth), the cluster layer (the Borg EuroSys paper), monitoring and
time series (Borgmon from the SRE book, and the Monarch VLDB paper), and the storage and serving
floor (Colossus as the GFS successor, the Spanner OSDI paper, and the Dremel VLDB paper). Nothing
internal is named; the pages teach the concepts and cite the public papers. `sharding-and-collectives`
is taught from the public XLA and JAX material only, and never implies the author shipped it,
per the session-notes gap.

**Rules that hold across every page.** Public sources only, cited: the OpenXLA documentation and
the OpenXLA repository for XLA, StableHLO, PJRT, and the C API; the TFRT repository and the
TensorFlow graph-optimization guide; LLVM and MLIR. The site's writing rules apply through (no em
dashes, plain and specific, no hype). Each module carries the module shape: a plain read, the deep
dive, self-checks, a figure where one helps, and the lens. A lab is not required for this section.

Done when: a reader can climb from what a compiler and a runtime are to the plugin boundary, the
buffers that cross it, execution, scale, the runtime underneath, and the performance work, and can
defend each claim in the section out loud.

### 7.18 Teaching a reader with no CS floor — IN PROGRESS

The site is a good ladder with no ground floor and no handrail. This workstream fixes both, so a reader
who has never programmed can start, and a reader with gaps stops blaming themselves at the first
undefined noun.

**The one change that carries it: thread one artifact through every layer.** Pick a single concrete
object (a click that becomes a request, the price of one instrument) and revisit it at every level, from
the gates to the accelerator, so each layer says "here is the same object one level down, and here is
what changed about it". It dissolves the fog because the reader learns one object fifteen ways rather
than fifteen subjects, and it makes the journeys the artifact story with every hop linking the module
that explains it. HELD for its own pass.

**Dropped (2026-12-26): the click panel.** The `:::click` panel, built for this workstream as the
"where the click is" note threaded through the modules, is removed from the site. The through-line never
landed for readers: a short standing note at the top of a module read as an unexplained aside rather
than a thread, and it repeated across dozens of modules without the reader having learned what it was
for. The directive is now inert (a step in `lib/render.ts` strips `:::click[...] ... :::` to nothing,
so an authored marker is harmless and invisible), and the panel component, its styles and its guard are
gone. The one-artifact idea above is not revived as a panel; if it returns it will be prose the reader
is walked into, not a standing note. No content markdown is edited, so the existing markers stay in
place and render away.

**In flight (2026-12-18).**
- Prerequisites: a `requires` list on a module, rendered as Read first, so no reader starts above their floor.
- A third register, Like I am new, driven by a `:::new` block, beside Full read and In a hurry.
- Quizzes: a `:::quiz` block, a question with options and an explanation, counted as a review item like a check.
- The on-ramp: a short track before the spine (what a computer does, a program, memory, a network, a server, latency), each with a tiny lab.
- Build your own: an interactive builder (place, wire, label) reusing the role shapes, with a goal and a plain pass or fail, on the rate limiter design and on module 12.

**Also planned.**
- Explain like I am new as content on every module, not only the register.
- One artifact threaded through the spine, and the journeys rebuilt as its story.
- A comprehension guard in CI: no undefined noun on first use in a module, checkable against the glossary.
- A cold read per track, one page handed to someone with no CS, and every place they stop recorded.

Done when a reader who has never programmed can start at the on-ramp and reach the runtime track without
hitting a noun the site never explained, and a reader with gaps can see what to read first at every step.

## 8. References (free and legal)

The books are used as reference and cited, never copied: **Designing Data-Intensive
Applications** (Kleppmann), **System Design Interview** (Alex Xu), **Cracking the Coding
Interview** (McDowell). Free sources that cover the same ground: the `system-design-primer`,
Google's SRE Book, van Steen and Tanenbaum's *Distributed Systems*, *Operating Systems: Three
Easy Pieces*, *Computer Networks: A Systems Approach*, and the provider documentation (AWS, GCP,
Cloudflare, Azure) which is current where a 2020 book is not.

## 9. Sequencing

1. **Foundations of the field** (7.1) with the primitives, and the design-system extend (7.3).
2. **Cloud foundations** (7.2), in parallel across subagents.
3. **Dual register** (7.4), **study mechanics** (7.5), and the **atlas plus search** (7.7).
4. **Interactivity** across modules (7.6) and **system design** expansion (7.8).
5. **Runnable projects** (7.9), the **content review** (7.10), and **labs** (7.11).
6. **CI and deploy** (7.12) and the **earlier gaps** (7.13).

## 10. How to run the work (delegation)

- Independent, parallelizable content goes to subagents, one module or one small batch each, in
  its own worktree, with a brief that starts with research, requires verification, and ends by
  opening a PR. The coordinator (the main session) reviews and merges.
- The connective layer (Foundations of the field) and the design system are built by the
  coordinator directly, because they hold the voice and the structure.
- Shared files (`tracks.ts`, `glossary.ts`, `figures/index.ts`, `journeys.ts`, `designs.ts`,
  `app.css`) are merged by hand. Never a blanket `git add -A`.
- Every PR is verified: typecheck, test, build, and the labs, plus a headless render of any new
  page. No em dashes. Human writing.

## 11. Definition of done, overall

The site is done when a reader can start at the beginning with no inherited model, read the spine
in order, follow a journey to see how a system fits, work a design problem with the method, build
a project, and look anything up in the atlas, and finish with the feeling that nothing in the
field is hidden from them, because they can derive it from the rules.

