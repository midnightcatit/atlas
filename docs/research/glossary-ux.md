# Glossary UX for `/glossary`

Research and decision document. December 2026. It sits beside `docs/research/catalogue-ux.md`
(the `/design` browse workspace) and reuses its decisions where they fit, so the two reference
sections of the site read as one thing.

## The question

The glossary is 925 terms, each a one-sentence definition in `apps/site/src/lib/glossary.ts`. Today
it is one page: grouped by letter, a filter box, a count, and a rail (`routes/glossary/+page.svelte`).
Every term is also used inline as a `[[term]]` popover in the deep dives (`lib/content.ts`), and the
atlas lists each term as a row that jumps to its letter (`lib/atlas.ts`).

That is a definition list. It answers "what does this word mean" in one line. It does not answer the
questions a foggy reader actually has: why does this exist, what does it look like in practice, where
does it show up, what do people get wrong about it, and where do I go next. This document decides
whether some terms should get a real page, what that page holds, and how the index, the popovers, the
atlas and the review queue change around it.

This is a decision document. Each decision states what we build and why, with the source that supports
it. Sources are numbered and listed at the end.

## The reader

The same reader the catalogue spec names: never handed the mental model, the fog, the sense that
everyone else already gets it. Two consequences carry over. Fog is a working-memory problem, so a page
shows one idea per panel and nothing else. The common-sense gap is a findability problem, so the index
needs more than one way in and the popover needs a way out to the long version.

A second reader exists here that the catalogue does not have: the reader mid-lesson, who hit a dotted
word and wants either two lines or the full story, and decides in a second which one. The popover and
its "open the page" action are built for that second.

---

## Revisions (December 2026)

Two decisions below changed after the first build. They are recorded here, and again in place, rather
than folded into the original text, so the doc shows both what was decided and what moved.

- **D1, revised.** A term without a page still opens something. Every term is clickable, and every
  click shows the term's detail in a modal. A term that has a page shows a "Full page" action in that
  modal, which drills to the page. No term is a dead end. The original D1 said a stub stays a popover
  with no page and linked only to a letter anchor; that is no longer true.
- **D3, revised.** The tier is visible to the reader as a quiet chip on the row and on the term's
  detail. The index keeps its letter navigation but moves it to a sticky top bar, not a side rail, and
  the filtering is exhaustive: the search and the facets narrow the whole list, not letters and
  numbers only. The original D3 put the letters in a rail and the tier was implicit.

---

## D1. The term page: one shape, three tiers

**Revision.** A stub is not a dead end. Every term opens its detail in a modal, and the modal offers a
"Full page" action only when the term has a page. The page itself is unchanged below.

**Decision.** A term page is one measured column of panels, the same shape as a design spine
(`routes/design/[slug]/+page.svelte`), with a supporting rail. The panels, in order, with a word
budget each (the site's digestibility rule is 120 words a panel):

| # | Section | Shows | Budget | Tiers |
| --- | --- | --- | --- | --- |
| 1 | Header | The term, the existing one-line definition as the lede, and chips (domain, tier) | the existing sentence, 35 words or fewer | all |
| 2 | In plain terms | The term explained without jargon, in the site's plain-terms callout | 90 | all |
| 3 | The idea, more precisely | The technical register: the mechanism, the parts, the terms it is built from | 120 | working, deep |
| 4 | A concrete example | One worked case with real values, or a small figure | 110 | working, deep |
| 5 | Where you meet it | The real systems, products and moments a person actually meets it | 90 | working, deep |
| 6 | What people get wrong | The common confusion, the misuse, and what it is not | 80 | deep |
| 7 | The first principle | The problem it exists to solve, stated before the solution | 90 | deep |
| 8 | Related terms | Three to six terms, each a link | a list, no prose | all |
| 9 | Used in | The modules and designs that use the term, as backlinks | a list, no prose | all |
| 10 | References | Two to four sources, for the deep tier only | a list | deep |

A full deep page is about 615 words of prose across six panels, each inside the 120-word rule.

**What a stub shows versus a deep term.**

- **A stub** (the one-line definition only) is not a page. It stays a popover, and its row in the
  index and its entry in the atlas link to the letter anchor, exactly as now. No thin page is ever
  rendered.
- **A short page** (working tier) renders sections 1, 2, 4, 5, 8, 9. It answers "what is it, show me,
  where does it live, what is next" and stops.
- **A deep page** (foundational tier) renders all ten. It adds the technical panel, the confusion, and
  the first principle, which are the three that turn a definition into an explanation.

**Why.**

- Progressive disclosure is "show the few things most readers need first, defer the larger set until
  asked" [1], and a page past two disclosure levels has low usability [1]. The page is the second
  level (the popover is the first); the tiers are how much of that second level a term earns, not a
  third level inside it.
- The plain panel, then the technical panel, is the site's existing dual register, the same "In plain
  terms" callout and the same "Full read / Plain read" toggle a module uses (`ModuleArticle.svelte`;
  the design page labels the second option "In a hurry"). A term page should not invent a new
  register.
- The section set is the CNCF glossary template (a quick summary, "Problem it addresses", "How it
  helps") grown by the two things a learner site needs and a reference site does not: a concrete
  example and the common confusion [7]. CNCF states the first principle as its own section, "Problem
  it addresses", and asks authors to link existing terms on first mention [7]. The CNCF glossary as a
  whole is the closest working model: a plain-language definition for a technical and a non-technical
  reader, with a real-world example where it helps [6].
- A definition is not the same as an explanation. The SEP separates the dictionary definition of a
  word (its nominal meaning) from an explicative account of what the concept is for, and a term page
  needs both [10]. The plain panel is the dictionary part, the first-principle panel is the explicative
  part, and the example panel is what makes either one concrete.
- "What people get wrong" is the misuse the reader will otherwise repeat, which is the thing a
  glossary definition never carries and a teacher always does. It is the section the earlier spec's
  "common-sense gap" reader most needs [18].
- A formal definition is term, class, and differentiating characteristics, and it should define a noun
  with a noun and avoid "X is when" [9]. The plain panel and the precise panel together cover that;
  the precise panel is where the differentiating characteristics live.

**Options considered.** (a) One uniform page for all 925 terms. Rejected: it manufactures 850 thin
pages and a maintenance debt with no reader benefit, and thin reference pages are exactly what search
engines and readers punish. (b) A single long page per term with no tiers. Rejected for the same
reason plus the 120-word panel rule. (c) The tiered shape above. Recommended.

## D2. The route and the data model

**Decision.**

- **Route.** `/glossary/<slug>`, prerendered, one page per term that has one. The slug is the existing
  glossary key (`flip-flop`, `false sharing`), which is already lower-case and hyphenated and is the
  same token `[[term]]` uses, so nothing new is invented. MDN is the model: every term has its own URL
  and the index is browsable and filterable [5], and the CNCF glossary uses the same one-page-per-term
  shape [6]. `entries` is generated from the set of terms that carry a page.
- **The stub stays the map.** `GLOSSARY: Record<string, string>` remains the one-line source of truth.
  It keeps powering the popover, the drift test, the index rows and the atlas. Nothing about the
  existing 925 entries changes.
- **The page is a record.** A term with a page gets a markdown file at
  `apps/site/src/content/terms/<slug>.md`, with front-matter, parsed by the existing pipeline
  (`lib/content.ts`, `lib/frontmatter.ts`). Front-matter fields:

  ```yaml
  ---
  tier: deep            # deep | working
  domain: hardware      # one value from the glossary taxonomy (D3)
  kind: concept         # concept | mechanism | metric | protocol | tool
  related: [setup-time, hold-time, slack]
  references:
    - Author, Title
  last_reviewed: 2026-12-18
  ---
  ```

  The body carries the panels, using the conventions already in the pipeline: `:::plain` for the
  plain panel, `:::figure[slug]` for the example figure, `:::check` for the review hook (D5), and
  `[[term]]` for links to other terms. `related` and `uses` are read from the record; `uses` (the
  modules and designs that name the term) is derived, not stored, exactly as a design derives its
  "Used by" list (`routes/design/[slug]/+page.ts`).

- **Why markdown and not a second TS map.** The front-matter contract (`status`, `last_reviewed`,
  `references`) and the `:::plain` / `:::figure` / `:::check` / `[[term]]` conventions already exist
  and are already tested (`lib/content.test.ts`). Reusing them means a term page is authored and
  guarded the same way a module or a design is, with no new parser. Options were (a) grow
  `glossary.ts` into a record of objects, (b) a new `terms.ts` data module, (c) markdown files.
  (c) is recommended because it reuses the tested pipeline and keeps the one-line map untouched.

- **The inline popover gains one action.** Today the popover is a `<span role="tooltip">` inside a
  `<button class="term">` (`lib/content.ts`), revealed on hover, focus or click. When the term has a
  page, the popover gains a real link, "Full page", to `/glossary/<slug>`, rendered inside the tooltip.
  A stub keeps the plain popover with no link.

  Why a link and not a bigger popover: tooltips are microcontent for non-essential, brief information,
  and anything a reader must act on belongs on the page, not in a tooltip that disappears [3]. The
  Wikipedia style guide says the same from the other side: a definition longer than a short paragraph
  indicates a need for an article and a link to it from the definition [8]. A concept page in the docs
  the reader already uses has the same shape: a short explanation, a worked example, and a link out to
  the deeper idea [11]. The link sits inside the tooltip because it is only meaningful once the reader
  has chosen to open it, and it must be a real anchor with a visible focus state so the keyboard path
  works [3].

- **Breadcrumbs.** The page shows `← Glossary` and, when the index is grouped by domain (D3), a
  `Part of <domain>` trail, using the existing `.crumb` and `.part-of` markup from the design page.
  Breadcrumbs reflect the site's hierarchy, not session history, and the current page is the last item
  and is not a link [4]. A flat `Glossary / Term` is one level, so the domain trail is optional and
  only earns its place when the reader arrived from a domain grouping.

- **Related-term links.** Section 8 renders the record's `related` list as links; a related term that
  is a stub links to its index row's anchor, and one with a page links to its page. This is the
  "outgoing links" the Wikipedia glossary guide asks for, and the "used in" backlinks are the
  "incoming links" [8].

## D3. The index: a page, not a workspace

**Revision.** The tier is shown to the reader as a quiet chip on every row and on the term's detail.
The letter navigation stays but moves from a side rail to a sticky top bar, and the filtering is
exhaustive: the search and the facets narrow the whole list, not letters and numbers only.

**Decision.** `/glossary` stays a single scrolling page with a facet rail and a list, and does not
adopt the fixed-height browse workspace (facet rail, list pane, master-detail) from `/design`.

- **Grouping.** Default is alphabetical, with a toggle to group by domain. Alphabetical is the
  reference default and what a glossary is [8]. Domain grouping is the second way in for the reader
  who does not know the word and only knows the area.
- **A row.** The term in the body face, a tier chip (`stub` / `working` / `deep`), a domain chip, the
  one-line definition in secondary text, and a mono `used in N` count. A row with a page is a link to
  `/glossary/<slug>`; a stub row is plain and carries the same popover as inline use, so the index
  itself still answers "what does this mean" without leaving.
- **Facets.** Three, multi-select, each counted, reusing the browse filter module
  (`lib/components/browse/filter.ts`, `types.ts`) and its "within a facet OR, across facets AND,
  counts reflect the other facets" model:
  - `domain`: the glossary taxonomy (hardware, memory and caches, operating systems, concurrency,
    networking, distributed systems, storage and files, data and analytics, security, machine
    learning, cloud, performance, tooling). One value per term.
  - `kind`: concept, mechanism, metric, protocol, tool.
  - `tier`: stub, working, deep (what the reader gets if they open it).
  The used-in count is a **sort**, not a facet, and it is bucketed (core 10 or more, working 3 to 9,
  stub 1 to 2) when it needs to be a filter. A raw integer is a poor facet; the bucket is the thing a
  reader means.
- **Search.** The existing filter box, matching the term and its definition, plus the same `/`
  shortcut the atlas and the design catalogue use. Search and facets are one pass; a "Clear all"
  resets both.
- **Keyboard.** Rows are links, so native Tab and Enter already work and no roving `tabindex` is
  needed. `/` focuses the search, `Escape` clears it, and the letter or domain nav is a jump list.
  The roving-tabindex listbox from the catalogue exists because its rows select a heavy detail pane
  and must not contain links; here a row navigates, and a link is the correct control [14, 18].
- **Mobile.** One column. The first screen is the list and the search, because deferring secondary
  content is the mobile rule, and the facet rail becomes a tray, the pattern the catalogue already
  uses (catalogue-ux D5) [2]. The letter nav stays as a compact jump list; a full breadcrumb trail is
  not shown on a small screen [4].

**Why a page and not the workspace.**

- The workspace's master-detail pane earns its cost when the detail is a heavy artefact the reader
  compares against others: the design map and spine. A glossary row's detail is a definition, which is
  already on the row. A second pane that repeats the row would add a mode, a query parameter and a
  focus model for nothing [18].
- Faceted navigation is still right for the findability problem (a term is polyhierarchical: it sits
  in a layer, has a kind, and is used in many modules, so one browse tree would misplace it) [15, 16].
  The facet rail alone gives that; the workspace does not.
- Direct access beats sequential access for a set this size, so the reader reaches a term by typing or
  by a facet, not by scrolling [17]. A filter box over 925 one-line rows already gives that.

**Options considered.** (a) Keep the index exactly as it is. Rejected: it cannot express "has a page"
or "used in N", and it gives the reader no way to browse by area. (b) The full browse workspace.
Rejected above. (c) A page with a facet rail and a list. Recommended.

## D4. Which terms deserve a page

**Decision.** Three tiers, sized so the reader can feel the rule:

| Tier | What the reader gets | Rule the reader feels | Rough count |
| --- | --- | --- | --- |
| **Foundational** (deep page) | The full ten-section page | "If I do not know this, the module will not make sense" | 70 to 90 |
| **Working** (short page) | Sections 1, 2, 4, 5, 8, 9 | "I met this in a lesson and want the longer version" | 220 to 260 |
| **Stub** (no page) | The one-line popover and a row | "A name or a narrow term I only need one line for" | about 600 |

The counts sum to about 925. The rule is objective, not a taste call: a term's tier follows its
**used-in count** (how many modules and designs name it) and its **in-degree among terms** (how many
other terms' definitions lean on it). The foundational tier is the terms that are both heavily used
and heavily depended on; the working tier is used but not depended on; the stub tier is used once or
not at all, or is a pure cross-reference (a "See X" entry), or is a name, an acronym, or a tool.

**The first batch to author.** The foundational set for the bottom of the spine, the terms the first
modules lean on, because they have the highest in-degree, the foggy reader meets them first, and they
are stable. From the top of `glossary.ts`: clock, latch, flip-flop, register, metastability,
synchronizer, setup time, hold time, propagation delay, slack, critical path, finite state machine,
mux, hazard, latency, throughput, jitter, pipeline, cache, cache line, false sharing, page, tlb,
syscall, context switch, atomic, lock-free. That is about 27 terms, and they are the whole
foundational tier for the foundations and operating-systems tracks.

**Why these first.** They are the terms every later latency, memory and concurrency claim is quoted in
(`tracks.ts` quant lenses say so directly), so a page for each pays off across many modules, and they
are the ones the review queue can start testing first (D5). Authoring the most-depended-on terms first
is the same rule the CNCF glossary uses to mark a `fundamental` term: one that is needed to understand
the others [7].

**Options considered.** (a) Page every term. Rejected in D1. (b) Page only the ten most-used terms.
Too thin to make the index's `tier` facet meaningful or to fix the fog for the early modules.
(c) The three tiers above, authored from the bottom of the spine up. Recommended.

## D5. How it stays true

**The existing guard.** `lib/glossary.test.ts` fails when a `[[term]]` in any content file has no
glossary entry. That guard stays and keeps the one-line map complete.

**The page guard.** A new `lib/terms.test.ts`, built on the same eager glob the other content tests
use (`lib/content.test.ts`), enforces:

1. **No orphan page.** Every `content/terms/<slug>.md` has a matching key in `GLOSSARY`. A page for a
   term the popover does not know is a bug.
2. **Minimum shape per tier.** A `deep` page has all ten sections present and non-empty; a `working`
   page has sections 1, 2, 4, 5, 8, 9. A missing section fails the build, the same way a built module
   with no content fails today.
3. **Budget.** Each prose panel is 120 words or fewer, counted the way the site counts a panel.
4. **Front-matter contract.** `tier` is one of the known values, `domain` and `kind` are known values,
   `last_reviewed` is a date, and a `deep` page carries at least one reference. This is the same
   contract `content.test.ts` already enforces on modules, so a term page is held to a module's bar.
5. **The tier floor.** A term named `fundamental` in the glossary taxonomy has a page. This is the one
   forward-looking rule: the taxonomy says which terms must have pages, and the test says none is
   missing.

**How the atlas picks pages up.** `lib/atlas.ts` currently links a glossary row to
`/glossary#<letter>`. It changes to link to `/glossary/<slug>` when a page exists and to the letter
anchor when the term is a stub. Because the atlas reads the same map, a newly authored page appears in
the atlas with no atlas edit.

**How the review queue picks terms up.** The review index (`lib/review-index.ts`) is built from
`:::check` blocks in modules, journeys and designs. A deep term page can carry one `:::check` block,
and `buildReviewIndex` gains a fourth loop over terms, so a foundational term's self-test enters the
same spaced-repetition schedule as a module's. This reuses the existing mechanism rather than inventing
a second one, and it means authoring a page and adding it to review are one step.

**Options considered.** (a) No guard, review by eye. Rejected: the whole point of the existing drift
test is that eye review does not hold a 925-entry map together. (b) A single "has some content" check.
Rejected: it would let a deep page ship with half its sections missing, which is the failure the tier
system is meant to prevent. (c) The five-part guard above. Recommended.

## D6. Consistency with the rest of the site

**Decision.** A term page uses the module and design page shell, not a new one.

- **Shell.** The `← Glossary` crumb and the optional `Part of <domain>` trail (`.crumb`, `.part-of`,
  from the design page); a header with an eyebrow (`Term`), the term as an `h1`, the one-line
  definition as the lede, and a chip row (`.badges`, from the design page); a measured column
  (`--measure`) of panels, one idea per panel, the same `.spine` / `.panel` rhythm as the design page;
  a supporting rail (`--rail`) holding Related terms and Used in, the same `.rail-block` used on the
  design and module pages.
- **Register.** The plain panel is the existing `:::plain` callout. If a term page later adopts the
  "Full read / In a hurry" toggle, it reuses the module and design register control rather than adding
  a third. Figures use `:::figure` and the existing figure engine.
- **Tokens.** Page background `--substrate`; panels and rail cards `--die`; body text `--ink`;
  secondary text `--steel`; borders `--hairline` and `--hairline-strong`; links and focus
  `--signal`; the section rule and term accent `--clock` (the design spine's section colour); the
  dotted underline on inline terms stays `--copper`; selected or active state `--wash`; radius
  `--radius` and `--radius-lg`; type `--t-0` to `--t-6`; headings `--font-display`, prose
  `--font-body`, and chips, counts, slugs and code `--font-data` only. Mono is for data, never prose
  (AGENTS.md).
- **The index** uses the same tokens, the same chip styling as the design catalogue, and the same
  facet rail styling, so `/glossary` and `/design` read as siblings.
- **Docs shell.** The reader already knows the docs pattern, so the index and the term page follow it:
  a persistent sidebar for the letters or domains and an "on this page" outline on a term page [12],
  and a top-level index that groups the material by area and cross-links it [13]. This is the same
  shape the atlas and the design catalogue present, in the site's own tokens.

**Why.** The site already converged on one document shell for modules and designs; a third reference
section that invents its own would break the "one thing" feel the overhaul set out to reach
(PLAN.md 7.15). Reusing the components and tokens is also the cheapest path, since the shell, the
callout, the figure engine and the front-matter contract all already exist.

---

## Acceptance criteria

1. `/glossary/clock` renders a deep page with all ten sections; a working-tier term renders sections
   1, 2, 4, 5, 8, 9 and no others.
2. The index shows the tier, domain and used-in count on each row; a stub row has no page and a deep
   row links to one.
3. The inline `[[clock]]` popover in a module shows a "Full page" link that opens `/glossary/clock`;
   a stub term's popover shows no link.
4. Filtering the index by `tier=deep` and a search term narrows the list and updates the count, and
   the count is announced by the live region, matching the atlas and design behaviour.
5. `/glossary/<slug>` shows `← Glossary` and, when reached from domain grouping, a `Part of <domain>`
   trail; the term is the last breadcrumb and is not a link.
6. The atlas links a term with a page to its page and a stub to its letter anchor.
7. `lib/terms.test.ts` fails if a page is orphaned, a deep page is missing a section, a panel is over
   120 words, or a `fundamental` term has no page.
8. A `:::check` on a deep term page appears in the review queue with the same scheduling as a module's.
9. No console errors; secondary text meets 4.5:1; the page reads in the existing light and dark
   tokens.

## First batch (authoring order)

The foundational terms of the bottom of the spine, in the order the modules introduce them:
clock, latch, flip-flop, register, metastability, synchronizer, setup time, hold time, propagation
delay, slack, critical path, finite state machine, mux, hazard, latency, throughput, jitter, pipeline,
cache, cache line, false sharing, page, tlb, syscall, context switch, atomic, lock-free.

## Not worth building

- **A fixed-height browse workspace for `/glossary`** (facet rail, list pane, master detail). The
  detail pane earns its cost only when the detail is a heavy artefact the reader compares, which a
  definition is not (D3).
- **A page for every one of the 925 terms.** It manufactures hundreds of thin pages and a maintenance
  debt with no reader benefit, and the stub popover already answers the one-line case (D1, D4).
- **Virtualization or a "load more" list.** About 900 one-line rows is a small static list; the design
  catalogue already decided this at 80, and the same reasoning holds (catalogue-ux D7).
- **An LLM-drafted first pass over all pages.** The site's human-writing rule and the quality bar make
  a machine draft a liability; the foundational batch is authored by hand (D4).
- **A glossary graph view.** The concept map already shows the relationships; a second graph over terms
  duplicates it.
- **A raw used-in number as a facet.** Bucket it; an integer with a long tail is a poor filter (D3).
- **Etymology, pronunciation or IPA.** The site is a learning site, not a dictionary; the Wikipedia
  guide routes pure dictionary content to Wiktionary, and so do we [8].
- **Per-term comments or discussion.** Out of scope for a reference section.
- **Auto-linking every occurrence of a term.** Only `[[term]]` marks a term, and the drift test keeps
  that honest; auto-linking would rewrite prose the author did not mark (AGENTS.md).
- **A second route or alias (`/term/<slug>`).** One canonical URL per term (D2).

## Sources

1. Nielsen Norman Group, "Progressive Disclosure", Jakob Nielsen, 2006.
   https://www.nngroup.com/articles/progressive-disclosure/
2. Nielsen Norman Group, "Defer Secondary Content When Writing for Mobile Users", Jakob Nielsen, 2011.
   https://www.nngroup.com/articles/defer-secondary-content-for-mobile/
3. Nielsen Norman Group, "Tooltip Guidelines", Alita Kendrick, 2019.
   https://www.nngroup.com/articles/tooltip-guidelines/
4. Nielsen Norman Group, "Breadcrumbs: 11 Design Guidelines for Desktop and Mobile", Page Laubheimer,
   2018. https://www.nngroup.com/articles/breadcrumbs/
5. MDN Web Docs, "Glossary of web terms". https://developer.mozilla.org/en-US/docs/Glossary
6. CNCF, "Cloud Native Glossary". https://glossary.cncf.io/
7. CNCF, "Cloud Native Glossary Style Guide". https://glossary.cncf.io/style-guide/
8. Wikipedia, "Manual of Style/Glossaries".
   https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Glossaries
9. Purdue OWL, "Writing Definitions".
   https://owl.purdue.edu/owl/general_writing/common_writing_assignments/definitions.html
10. Stanford Encyclopedia of Philosophy, "Definitions". https://plato.stanford.edu/entries/definitions/
11. Stripe API documentation, "Idempotent requests". https://docs.stripe.com/api/idempotent_requests
12. Tailwind CSS documentation, "Styling with utility classes" (sidebar and "On this page" pattern).
    https://tailwindcss.com/docs/styling-with-utility-classes
13. Vercel documentation. https://vercel.com/docs
14. WAI-ARIA Authoring Practices Guide, "Listbox Pattern".
    https://www.w3.org/WAI/ARIA/apg/patterns/listbox/
15. Nielsen Norman Group, "Filters vs. Facets: Definitions", Kathryn Whitenton, 2014.
    https://www.nngroup.com/articles/filters-vs-facets/
16. Nielsen Norman Group, "Polyhierarchies Improve Findability for Ambiguous IA Categories", Page
    Laubheimer, 2018. https://www.nngroup.com/articles/polyhierarchy/
17. Nielsen Norman Group, "Direct Access vs. Sequential Access: Definition", Raluca Budiu, 2014.
    https://www.nngroup.com/articles/direct-vs-sequential-access/
18. This repo, `docs/research/catalogue-ux.md` (the `/design` browse workspace spec).

**Note on sources.** Wiktionary was attempted for the entry-shape comparison and returned HTTP 429
(rate limited) on three tries, so it is not cited directly; the Wikipedia style guide covers the same
dictionary-versus-encyclopedia distinction and points pure dictionary definitions to Wiktionary [8].
MDN [5] and CNCF [6, 7] supplied the glossary-specific patterns: a browsable index with a filter, one
page per term, and a definition template of summary plus problem plus solution.
