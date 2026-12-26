# The content model

A module can be read one of two ways. The old way is three reading registers behind a toggle: a
full deep dive, an in-a-hurry summary, and a from-zero walkthrough. The new way is one read: a
chapter of collapsible sections with a hero summary on top. A module chooses which way it is read
with one front-matter line, so the migration is per module and the modules still on the toggle keep
working.

This document is the template for the new way, the register policy that goes with it, and the three
guards that keep it honest. It is the spec a later rollout follows.

## Opting in

A module is on the new content model when its front matter carries:

```yaml
template: sections
```

The flag is read in two places. The page (`module/article`) renders the new layout when the flag is
set, and the guards below run only on the modules that carry it. A module without the flag is
untouched: it keeps `:::hurry` and `:::beginner` and the toggle, and the register guard still
requires those blocks of it (see `lib/registers.ts`).

Migration is incremental and one module at a time. Half-migrated is not a state; a module is either
on the toggle or on the new model, decided by the flag, never by guesswork.

## The template

A module on the new model is:

- **A chapter of collapsible sections.** Each `## ` becomes a section a reader can fold down to its
  heading, and each `### ` is a subsection inside one. The render pipeline splits the rendered
  segments on their headings (`splitSections` in `lib/render.ts`), so the page does not need a new
  field from the content loader.
- **A hero summary.** Three to five sentences at the top, above the first `## `, that orient the
  reader: what the topic is, the one idea that generates it, and what they can do once they have it.
  It is authored as a `:::hero[Title]` block and rendered as a callout above the first section.
- **Self-contained sections.** A section defines every term it uses in the sentence on first use,
  not only as a glossary popover, and is exhaustive for its own topic: a reader who stops at the end
  of a section is not left half-taught.
- **A figure or a worked example in every teaching section.** Each section carries at least one
  `:::figure[slug]` or one `:::example[Title]` block, so no teaching section is a wall of prose.
  Navigation sections and the lab (see the coverage guard) are exempt.
- **Inline asides.** Short callouts sit inside a section where they help: `:::plain` for a plain
  framing, `:::check` for a self-check, `:::quiz` for a question. They are inline, not a separate
  read.

### The blocks

The pipeline in `lib/render.ts` turns these into the page:

| Block                          | Renders as                            |
| ------------------------------ | ------------------------------------- |
| `:::hero[Title]` ... `:::`     | the hero summary callout at the top   |
| `:::example[Title]` ... `:::`  | a worked-example callout in a section |
| `:::figure[slug]`              | a figure from the figure registry     |
| `:::plain[Title]` ... `:::`    | a plain-terms aside                   |
| `:::check[Question]` ... `:::` | a self-check disclosure               |
| `:::quiz[Question]` ... `:::`  | a quiz with one correct option        |
| `[[term]]` / `[[term\|shown]]` | a dotted term popover                 |

The register blocks `:::hurry`, `:::beginner`, `:::plain-read`, and `:::new` stay parseable, and
`:::click` stays recognised as an inert directive that is stripped to nothing (the click thread was
dropped; see docs/PLAN.md, section 7.18). A module on the new model does not author `:::hurry` or
`:::beginner`; it reads in one register.

## The register policy

One read. There is no plain-versus-technical toggle on a module on the new model, and no third read.
The page hides the register control for such a module. The reader gets:

- the **hero summary** for orientation,
- the **sections** for the taught content, each self-contained,
- the **inline asides** for the plain framing and the extra beats.

Plain language is a property of the one read, not a separate register. It is checked by the
plain-language guard below, and the inline asides carry the short, everyday framing a `:::plain`
callout always has.

During migration the two policies coexist. A module on the toggle shows the three registers; a
module on the new model shows one read. A reader who had chosen "In a hurry" keeps that choice for
the modules that still offer it, and the new-model module ignores it, because it has one read.

## The guards

Three guards keep the model honest. They live in `lib/content-model.ts` as pure analyzers over raw
markdown, and run in `scripts/check-content-model.mjs` (and the inline check in
`scripts/check-first-use.mjs`). All three apply only to modules on the new model.

**The single switch.** `CONTENT_MODEL_ENFORCE` in `lib/content-model.ts` is the one line to flip.
It is `false` today: the guards report, they do not fail the build, because the rollout is not done.
Set it to `true` and a finding fails `pnpm check:content-model`, `pnpm check:first-use`, and the
content-model test. Nothing else changes.

### Guard (a): inline definitions

A term counts as defined only when the sentence explains it, not merely when it links to the
glossary with `[[term]]`. The guard finds each glossary term's first use in a section and reports it
when the sentence does not explain it: a bare use, or a linked use with no inline gloss. A
definitional cue next to the term (`, which`, ` is`, `:`, `(`, `called`, and the like) counts as an
explanation; a popover link alone does not.

The rule of thumb for an author: wrap the term on first use **and** explain it in the sentence.
"[[cache]], which is a small fast memory beside the processor, is where..." passes both this guard
and the older first-use guard, which still requires the wrap.

### Guard (b): plain language

A run of dense, clause-piled prose is a wall, and a reader who was never handed the mental model
stops there. The guard reads the paragraph prose of a module, splits it into sentences, and flags a
sentence that is too long (45 words or more) or shorter but piled with clause marks (35 words or
more with five commas, semicolons, or colons). It reports the sentence, its word and clause counts,
and the mean sentence length, so it is a reading aid and not a score. It does not invent a grade
level.

### Guard (c): coverage

A module on the new model must have sections, a three-to-five sentence hero summary, a figure or a
worked example in every teaching section, and every named mechanism defined on first use. The guard
reports:

- `no-sections`: the module has no `## ` sections;
- `no-hero`, `hero-not-first`, `hero-too-short`, `hero-too-long`: the hero summary is missing, is
  not above the first section, or is outside three to five sentences;
- `section-without-figure-or-example`: a teaching section carries neither a `:::figure` nor an
  `:::example` (or a fenced code block) and is not navigation or the lab;
- `undefined-term`: a term used in a section without an inline definition on first use, the same
  check as guard (a).

A section is exempt from the figure-or-example rule when its title is `Where this goes next`,
`References`, or `Lab`, because those are the way onward, the sources, and the exercise, not taught
prose. The list is `COVERAGE_EXEMPT_TITLES`.

## Running the guards

```bash
pnpm check:content-model            # all modules on the new model, with counts
pnpm check:content-model --report   # list every finding
pnpm check:content-model --module 58   # evaluate one module
pnpm check:first-use --report       # the old first-use guard, plus the inline extension
```

The first migrated module, 58 (the numbers that generate the rest), is the worked example: it has a
hero, five sections, a figure in the ladder and the speed-of-light section, a worked example in the
sections that have none, and one enforced term (little's law) wrapped and explained in the sentence.
It reports no finding under any of the three guards.
