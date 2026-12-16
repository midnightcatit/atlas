# Catalogue UX for `/design`

Research and spec. December 2026. Gates the browse workspace in PLAN.md section 7.16, sequencing step 2.

## The question

The design section will hold roughly 80 system designs: about 40 products, about 26 components, and 15 or more patterns, growing past that. How should one page present that catalogue so it never becomes a wall of scrolling, and so a reader who finds abstract material foggy can find their way?

This is a decision document. Each decision states what we build and why, with the source that supports it. Sources are numbered and listed at the end.

## The reader

The reader this is for was never handed the mental model: the fog, the common-sense gap, the sense that everyone else already gets it. Two consequences shape the design. First, fog is a working-memory problem, so the catalogue must reduce what is on screen at once and give one idea per panel when an item opens. Second, the common-sense gap is a findability problem, so the reader needs more than one way in: by kind, by domain, by how hard it is, and by the components a design uses. A single list ordered one way will lose them.

---

## D1. Layout: three modes over one workspace

**Decision.** `/design` is one page with a fixed-height workspace that fills the viewport below the top bar. The workspace has a facet rail, a list pane that scrolls on its own, and a main pane. The page itself does not scroll on desktop; only the list pane and the main pane do. Three modes share this workspace, chosen by a `mode` value in the URL:

- `catalogue`: facet rail plus list plus a quiet main pane that explains the workspace and shows the learning-order presets.
- `detail`: the same rail and list, with the selected design's map and spine in the main pane.
- `graph`: the same rail and list, with the dependency map (designs as nodes, uses as edges) in the main pane.

Catalogue and detail are one layout, empty and filled. Graph swaps only the main pane. Switching mode never reloads the list and never moves the reader's place in it.

**Why.**

- The content must not own the page scroll (PLAN 7.16). A workspace of three independently scrolling panes keeps the facets and the selected item in view at the same time, which is the property that makes faceted browsing work: when the reader changes a filter they see the result change at once, instead of pogo-sticking between a filter screen and a results screen [6].
- Direct access beats sequential access for a set this size: the reader should reach any design in a step or two, not by scrolling past the ones they do not want [5].
- The list pane scrolls inside a pane, not the page, so the facet rail and the detail stay anchored. `overscroll-behavior: contain` on the list stops the scroll chaining out to the page.
- A persistent, grouped left rail that stays put while the content scrolls is the shape every large docs site converged on (the Tailwind docs sidebar is the plain example) [16]. The facet rail is that rail for the catalogue.

**The graph mode.** The dependency map is an overview diagram over the whole set, drawn with the existing Svelte Flow engine. Selecting a node selects the same item in the list and the detail pane; drilling into a component recenters the graph on that component. The reader keeps the overview and the detail at once, which is the point of an overview diagram with focus and context, and the drill is a backtrack that always returns to the same place [15]. Landmarks (the components a reader is most likely to start from) are drawn more prominently so the map is readable at a glance [15].

**Widths.** At 1200px and wider: three panes (facets about `--rail` wide, list about 22rem, main takes the rest). Between 900px and 1200px: two panes, facets become a toggle above the list. Below 900px: one pane, see D5.

## D2. Facets: four, multi-select, counted, and one with search

**Decision.** Four facets, each a group of checkboxes:

| Facet | Values | Selection |
| --- | --- | --- |
| `kind` | product, component, pattern | multi-select |
| `domain` | the domains from the taxonomy research (storage, networking, coordination, data, streaming, caching, identity, and so on) | multi-select |
| `difficulty` | entry, mid, senior | multi-select |
| `uses` | the components a design uses, from `components[]` | multi-select, with a search-within-facet box |

Within a facet, values combine with OR. Across facets, they combine with AND. Every value shows a count.

**Why.**

- Faceted navigation is multiple filters over different dimensions of one item, not a single filter or a single hierarchy [2]. A design has a kind, sits in a domain, has a difficulty, and uses several components, so those are the dimensions.
- `uses` is multi-valued and a design fits more than one domain, which is a polyhierarchy. A single browse tree would have to pick one parent for each design and would lose the reader whose mental model puts it somewhere else. Facets are the tool the same source recommends once categories overlap [3].
- Multi-select within a facet is the disjunctive model, and the counts must be computed the same way: a value's count reflects the other active facets and the search, so the reader sees what checking it would yield before they check it [4]. Counts are computed in the same client pass as the list, so they are always exact at this size (no approximation, which only matters for massive indices [4]).

**How search combines.** Search and facets are one filter pass. The search box narrows the set first; facet counts reflect the narrowed set; checking a facet narrows it further. Search does not clear facets, and checking a facet does not clear the search. A single "Clear all" resets both and returns to the default order.

**Facet value search.** `uses` will hold every component across 80 designs, so it gets a small search box over its values and sorts values by count, the pattern for long facet lists [4].

**Kind as multi-select.** A design is exactly one kind, so `kind` could be single-select. It stays multi-select because the honest grouping a reader wants is often "the building blocks" (components and patterns together) against "the products", and because one control type across all facets is one thing to learn.

**Patterns.** `uses` covers components now. When patterns are a first-class field, add a fifth facet `uses-pattern` the same way. Do not merge components and patterns into one facet; they answer different questions.

## D3. Keyboard model

**Decision.** The list is a single-select listbox with a roving `tabindex`. Rows are options (selection updates the main pane); the "open full page" action is a separate link in the main pane, so the listbox never contains links, buttons, or checkboxes inside an option, which the listbox role does not support [1].

Roving `tabindex` over `aria-activedescendant`, because the user agent scrolls the newly focused row into view for free, which is exactly the behaviour a long list in its own pane needs; `aria-activedescendant` would make us scroll by hand [7].

Movement moves focus only; selection follows Enter, not focus. Selecting renders the detail pane, which mounts the map, so selection-follows-focus would do expensive work on every arrow key. The guidance is to keep selection off focus when selecting triggers heavy work [7].

The key map:

| Key | Action | Focus after |
| --- | --- | --- |
| `/` | Focus the catalogue search box | Search box |
| `j` / `Down` | Focus the next row | The new row |
| `k` / `Up` | Focus the previous row | The new row |
| `Home` / `End` | Focus the first or last row | That row |
| `Enter` | Open the focused design in the main pane (from catalogue, this enters detail) | Stays on the row; the main pane updates |
| `Escape` | From detail, close the detail pane and return to catalogue | The selected row |
| `Escape` | From the search box, clear it and return focus | The list |
| `f` | Move focus to the first facet | The first facet checkbox |
| `g` | Switch to graph mode | The list (selection is kept) |
| `c` | Switch back to catalogue or detail | The list |
| `Space` (in a facet) | Toggle the focused value | The same value |
| `?` | Show the key legend | The legend, dismissed with `Escape` |

`/` is the site's existing search shortcut; on `/design` the page owns it while mounted and points it at the catalogue box. The top-bar search stays reachable with Tab.

**Why.** Arrow and Home/End keys, type-ahead, and `aria-selected` are the listbox conventions [1]. A visible, persistent focus indicator and a focus target on every transition are required for a keyboard interface; never drop focus to the body [7].

## D4. Deep linking: one query string

**Decision.** All workspace state lives in the query string of `/design`:

```
/design?kind=component,pattern&domain=storage&difficulty=senior&uses=redis&q=cache&item=rate-limiter&mode=detail
```

- Facet values are comma-separated inside one param per facet; repeated params are also accepted.
- `q` is the search, matching the existing `/atlas?q=` convention so the header search keeps working.
- `item` is the selected design slug.
- `mode` is `catalogue`, `detail`, or `graph`. When `item` is present and `mode` is absent, the mode is `detail`.

Facet and search changes use `history.replaceState` so typing does not fill the back stack; changing the selected item or the mode pushes a history entry so Back undoes it. The whole state is one URL a reader can copy and share.

**Why.**

- A shared link must reproduce a facet set, a selected item, and a mode, so all three belong in the URL.
- Query params, not path segments, because a facet set is a filter, not a place in a hierarchy, and inventing path structure for it would lie about the information architecture.
- The URL is itself a location signal: a human-readable address is part of how a reader knows where they are and one of the ways a shared link carries context [8].
- Back should act as undo for in-page state like this, which is what `replaceState` plus a push on real navigation gives [9].

## D5. Mobile

**Decision.** Below 900px the workspace is one pane at a time.

- The list is the default pane. Selecting a row pushes the detail as its own view with a single "Back to catalogue" control that returns to the list at the same scroll position.
- The facet rail becomes a "Filters" button that opens a tray over the results, with the result count pinned at the top and the list visible and changing behind the tray. The tray has a "Show N results" button that closes it.
- Graph mode is desktop-first. On mobile it degrades to the list with a "Show map" control that opens the map fullscreen (the Svelte Flow engine already provides fullscreen).
- The learning-order presets and the "In a hurry" toggle stay visible; the difficulty facet is not hidden behind the tray because it is the main way a foggy reader narrows down.

**Why.**

- The list-details pattern recommends a stacked style below about 640px and side-by-side above, so one pane at a time is the expected shape on a phone, and the detail is reached by drilling down [10].
- The facet tray keeps results visible while filters are open and pins the result count, which is the current best pattern for faceted search on a small screen; it avoids the separate filter screen that forces the reader to leave the results to see the effect [6].
- On mobile, long content under a control should not bury the way out: keep the control reachable and treat it like a jump link [11].
- A full breadcrumb trail crowds a small screen and its tap targets get too small, so use one up-control instead of a full trail [12].

## D6. Progressive disclosure

**Decision.** Three levels, no more.

1. **A row** shows the title, a `kind` chip, the one-line lede, a `difficulty` chip, and a mono `uses N` count. Nothing else. This is what the catalogue shows before any selection.
2. **On selection**, the main pane shows, in order: the map first, then the spine panels one idea per panel (requirements, core entities, API, high-level per requirement, deep dives, final design), then the three anchors (where this runs, explain it in five sentences, the failure that happens in production), the deep-dive rungs with their seniority chips, and the "used by" backlinks.
3. **The "In a hurry" toggle** is off by default. On, it collapses the deep-dive rungs to the Know-this rung plus the five-sentence explainer and the failure anchor. The map and the spine headings stay. It reuses the module register.

**Why.**

- Progressive disclosure means showing the few things most readers need first and deferring the larger set until asked, and the split must put the frequently needed material up front [13]. The row is the initial display; the detail is the secondary display; In-a-hurry is a second collapse, not a third level.
- Designs that go past two disclosure levels have low usability, so the only collapse is In-a-hurry; the detail pane is not an accordion of closed panels by default [13].
- Hiding content behind controls raises the interaction cost and hides information, so do not collapse the panels a reader needs to answer the question; the detail pane scrolls as visible panels [14]. Readers do scroll when the content is relevant and well structured [14].
- The map first and one idea per panel is the fog constraint: the catalogue's job is to get the reader to the map, and the map is the one picture that carries the shape before any prose [PLAN 7.16].

## D7. Performance: prerender and filter on the client, no virtualization

**Decision.** Prerender `/design` as static HTML. Ship the list fields for all designs (id, slug, title, kind, domain, difficulty, uses count, lede) in the page payload and filter, count, and sort them in memory on the client. Do not virtualize the list. The full spine content for a design stays on its prerendered `/design/<slug>` page and is loaded into the main pane only when that design is selected.

**Why.**

- 80 rows is small. The list payload is a few tens of KB of text. Filtering and recounting 80 objects on each keystroke is trivial and needs no server, which suits a static build.
- Virtualization would break the roving-tabindex model: focus must move to a real row, and the browser scrolls that row into view, which requires the row to exist in the DOM [7]. It would also break find-in-page and deep-linking to a row.
- `aria-setsize` and `aria-posinset` are only needed when options are loaded as the user scrolls, that is, when the DOM omits rows [1]. Since we render every row, we omit them.
- Approximate facet counts are a concern only for massive indices; at 80 records the counts are exact [4].
- Honest statement: virtualization is not needed here. Revisit only if the catalogue grows past a few hundred rows, and if it does, the cost is the focus and accessibility work above, not the rendering.

**Prerendered HTML against client filtering.** The default, unfiltered catalogue is the prerendered list, so the page is indexable and works with JavaScript off. Hydration turns on filtering, facets, keyboard, and the panes. The per-design pages are prerendered separately and stay the canonical, shareable URLs for a single design; the main pane is a convenience over them, not a replacement.

## D8. Accessibility

**Decision.**

- **List.** `role="listbox"` with an accessible name; each row `role="option"` with `aria-selected`. One roving `tabindex="0"` at a time, the rest `tabindex="-1"`. No `aria-setsize`/`aria-posinset` (see D7). No interactive elements inside an option [1].
- **Facets.** Each facet is a `<fieldset>` with a `<legend>`, holding checkboxes. Each checkbox's label includes the value and its count, so the count is part of the accessible name, not a stray number next to the box.
- **Focus management.** Focus is always visible and never lost to the body. Selecting a row keeps focus in the list, because moving focus into the main pane would move the reader's place. Opening the full page moves focus to the detail heading. `Escape` from the main pane returns focus to the selected row. Focus and selection are shown as different things: focus is the ring, selection is the row state [7].
- **Live region.** The result count ("X of N designs") is `role="status" aria-live="polite"`, updating on every facet or search change. This mirrors the existing atlas and glossary pattern.
- **Contrast and state.** Secondary text uses `--steel` on `--die`, which clears AA at the sizes used. The selected row uses the `--wash` fill plus a `--signal` left border, never colour alone, so the selection is not conveyed by hue only [8]. The focus ring is the existing `--signal` 2px `:focus-visible` outline. Chips read in the data face (`--font-data`), which is for data, not prose.
- **Motion.** Pane transitions respect the global `prefers-reduced-motion` rule already in `app.css`.

## D9. The learning-order rail

**Decision.** Above the list, three preset buttons: "Start here" (difficulty entry), "Working knowledge" (entry and mid), "Go deep" (mid and senior). Each sets the `difficulty` facet and sorts by the learning order, which is the entry-to-senior sequence the three rungs already encode. They are presets over the same facets, not a separate structure, and they write to the same URL.

**Why.** A reader who is lost does not want to reason about facets first; the presets give a direct path with one click and then leave the facets visible so the reader can see what the preset did and adjust it [5], [13].

## D10. Acceptance criteria

A reviewer can run this checklist against the built page.

1. At 1280px wide, the page body does not scroll. The list pane scrolls on its own; the facet rail and the main pane stay in place.
2. Loading `/design?kind=component&uses=redis&q=cache&item=cache&mode=detail` in a fresh tab reproduces the checked facets, the search text, the selected item, and the detail pane.
3. `j` and `k`, and Up and Down, move the focused row; the focused row scrolls into view inside the pane; the focus ring is always visible.
4. `/` focuses the catalogue search from anywhere on the page. Typing filters the list and updates the count, and the count change is announced by the live region.
5. Selecting a row updates the main pane and leaves focus in the list. `Escape` returns focus from the main pane to the selected row.
6. Checking a facet value updates the counts on the other facet values and the result count. No value shows a nonzero count that yields zero results.
7. "In a hurry" off and on change the main pane; the map and the spine headings stay in both.
8. At 375px wide: one pane at a time; "Filters" opens a tray over the list with the count pinned; graph mode offers a fullscreen map.
9. With JavaScript disabled, the unfiltered catalogue renders as a list of designs with their titles.
10. The list payload for 80 designs stays under about 60 KB uncompressed.
11. Secondary text meets a 4.5:1 contrast ratio; the selected row is distinguishable without colour.
12. No console errors on load or on filtering.

---

## Not worth building

- **Virtualization at 80 rows.** It costs the roving-tabindex focus model, find-in-page, and deep-linking to a row, and buys nothing at this size (D7).
- **Infinite scroll or a "load more" list.** Sequential access hides items and fights the fixed-pane model; the reader should reach any design directly [5].
- **A separate `/design/browse` route.** One page with query state is simpler to share and to keep in sync.
- **Server-side filtering.** The site is a static build; there is no server to filter on, and 80 rows do not need one.
- **A tree or hierarchy nav for the catalogue.** Designs are polyhierarchical, so a single tree would misplace them; facets are the right tool [3].
- **A saved-views or bookmarks UI.** The URL is the saved view; the browser bookmark is the store.
- **Disclosure past In-a-hurry.** Three or more levels have low usability; one collapse is enough [13].
- **A carousel anywhere in the catalogue.** Carousels are sequential access and are for short lists only [5].
- **A single combined "uses" facet for components and patterns.** They answer different questions; keep them separate (D2).

## Sources

1. WAI-ARIA Authoring Practices Guide, Listbox Pattern. https://www.w3.org/WAI/ARIA/apg/patterns/listbox/
2. Nielsen Norman Group, "Filters vs. Facets: Definitions", Kathryn Whitenton, 2014. https://www.nngroup.com/articles/filters-vs-facets/
3. Nielsen Norman Group, "Polyhierarchies Improve Findability for Ambiguous IA Categories", Page Laubheimer, 2018. https://www.nngroup.com/articles/polyhierarchy/
4. Algolia documentation, "Faceting". https://www.algolia.com/doc/guides/managing-results/refine-results/faceting/
5. Nielsen Norman Group, "Direct Access vs. Sequential Access: Definition", Raluca Budiu, 2014. https://www.nngroup.com/articles/direct-vs-sequential-access/
6. Nielsen Norman Group, "Mobile Faceted Search with a Tray: New and Improved Design Pattern", Kathryn Whitenton, 2015. https://www.nngroup.com/articles/mobile-faceted-search/
7. WAI-ARIA Authoring Practices Guide, Developing a Keyboard Interface. https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/
8. Nielsen Norman Group, "Navigation: You Are Here", Susan Farrell, 2015. https://www.nngroup.com/articles/navigation-you-are-here/
9. Nielsen Norman Group, "Anchors OK? Re-Assessing In-Page Links", Amy Schade, 2017. https://www.nngroup.com/articles/in-page-links/
10. Microsoft Learn, "List/details - Windows apps". https://learn.microsoft.com/en-us/windows/apps/design/controls/list-details
11. Nielsen Norman Group, "Accordions on Mobile", Raluca Budiu, 2015. https://www.nngroup.com/articles/mobile-accordions/
12. Nielsen Norman Group, "Breadcrumbs: 11 Design Guidelines for Desktop and Mobile", Page Laubheimer, 2018. https://www.nngroup.com/articles/breadcrumbs/
13. Nielsen Norman Group, "Progressive Disclosure", Jakob Nielsen, 2006. https://www.nngroup.com/articles/progressive-disclosure/
14. Nielsen Norman Group, "Accordions Are Not Always the Answer for Complex Content on Desktops", Hoa Loranger, 2014. https://www.nngroup.com/articles/accordions-complex-content/
15. Nielsen Norman Group, "Navigating Large Information Spaces", Jakob Nielsen, 1995. https://www.nngroup.com/articles/navigating-large-information-spaces/
16. Tailwind CSS documentation, sidebar navigation. https://tailwindcss.com/docs/installation
