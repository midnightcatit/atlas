/**
 * The content-model guards.
 *
 * A module on the new content model (front matter `template: sections`) is one
 * read: a chapter of collapsible sections, a three to five sentence hero summary
 * at the top, and inline asides, with no plain-versus-technical toggle. Each
 * section is self-contained, defines every named mechanism in the sentence on
 * first use, and carries a figure or a worked example. See docs/content-model.md
 * for the template, and render.ts (`:::hero`, `:::example`, `splitSections`) for
 * how a page renders it.
 *
 * Three guards keep the model honest. All three apply only to modules on the new
 * template, so the modules still on the old register toggle are untouched. None
 * of them is a gate yet: they report, and the single switch `CONTENT_MODEL_ENFORCE`
 * below turns reports into failures once the rollout is done.
 *
 *   - Inline definitions. A term is defined only when the sentence explains it,
 *     not merely when it links to the glossary with `[[term]]`. A bare first use
 *     and a linked first use with no inline gloss both fail.
 *   - Plain language. A run of long, clause-piled sentences is flagged, with the
 *     sentence and its counts, so the reader is not handed a wall.
 *   - Coverage. A module has sections, the hero summary is present, each teaching
 *     section carries a figure or a worked example, and every named mechanism is
 *     defined on first use.
 *
 * The analyzers are pure and read raw markdown, so they run in a node script
 * (scripts/check-content-model.mjs) and in the colocated test without rendering.
 */

import { GLOSSARY } from './glossary.ts';
import { FIRST_USE_ALLOWLIST, FIRST_USE_FOLLOWUP } from './first-use.ts';
import { isSectionsTemplate, stripFrontmatter } from './registers.ts';

/** The single switch: false is report mode (does not fail), true is enforcing. */
export const CONTENT_MODEL_ENFORCE = false;

/** The hero summary is three to five sentences; outside that it is not a summary. */
export const HERO_MIN_SENTENCES = 3;
export const HERO_MAX_SENTENCES = 5;

/** A sentence this long is a wall regardless of how it is built. */
export const LONG_SENTENCE_WORDS = 45;
/** A shorter sentence with this many clause marks is clause-piled. */
export const CLAUSE_SENTENCE_WORDS = 35;
export const CLAUSE_MARKS = 5;
/** Consecutive dense sentences that read as one piled run. */
export const DENSE_RUN = 3;

/** Sections that are navigation or the exercise, not teaching prose, and so are
 *  exempt from the figure-or-worked-example requirement. Lowercased titles. */
export const COVERAGE_EXEMPT_TITLES: readonly string[] = [
	'where this goes next',
	'references',
	'lab',
];

export interface ModelDoc {
	/** Path shown in the report, e.g. "content/00.md". */
	path: string;
	/** The raw markdown, front matter included. */
	text: string;
}

// ---------------------------------------------------------------------------
// Shared markdown helpers
// ---------------------------------------------------------------------------

/** A raw section: its title and the markdown between it and the next `## `. */
export interface RawSection {
	title: string;
	body: string;
}

/**
 * Split a body into the hero region (everything before the first `## `) and its
 * top-level sections. A `## ` line inside a fenced code block is not a boundary,
 * matching the renderer. `### ` lines stay inside their parent section.
 */
export function splitRawSections(md: string): { hero: string; sections: RawSection[] } {
	const body = stripFrontmatter(md);
	const sections: RawSection[] = [];
	let title = '';
	let buf: string[] = [];
	let fenced = false;
	const flush = () => {
		if (buf.join('').trim() || title) sections.push({ title, body: buf.join('\n') });
		buf = [];
	};
	let hero = '';
	const heroBuf: string[] = [];
	let started = false;
	for (const line of body.split('\n')) {
		if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
		const h = fenced ? null : /^##\s+(.+?)\s*$/.exec(line);
		if (h) {
			if (!started) {
				started = true;
				hero = heroBuf.join('\n').trim();
			}
			flush();
			title = h[1]!.trim();
		} else if (started) {
			buf.push(line);
		} else {
			heroBuf.push(line);
		}
	}
	if (!started) return { hero: heroBuf.join('\n').trim(), sections: [] };
	flush();
	return { hero, sections };
}

/** Whether a section carries a figure. */
export function hasFigure(section: RawSection): boolean {
	return /^\s*:::\s*figure\[[a-z0-9-]+\]/m.test(section.body);
}

/** Whether a section carries a worked example: an `:::example` block or a fenced
 *  code block (the two ways a step-by-step is written). */
export function hasWorkedExample(section: RawSection): boolean {
	return (
		/^\s*:::example(?:\[[^\]]*\])?\s*$/m.test(section.body) || /^\s*(```|~~~)/m.test(section.body)
	);
}

/** Whether a section is exempt from the figure-or-worked-example requirement. */
export function isCoverageExempt(section: RawSection): boolean {
	return COVERAGE_EXEMPT_TITLES.includes(section.title.toLowerCase());
}

/** The body of the first `:::hero[...]` block, or null when there is none. */
export function heroBody(md: string): string | null {
	const m = /:::hero(?:\[[^\]]*\])?\n([\s\S]*?)\n:::/.exec(md);
	return m ? m[1]!.trim() : null;
}

// ---------------------------------------------------------------------------
// Prose extraction
// ---------------------------------------------------------------------------

/**
 * The readable prose of a fragment, with fenced code, table rows, headings and
 * directive marker lines dropped, and inline `[[term]]` markup kept so a caller
 * can still tell a linked use from a bare one. Paragraph and list text survive.
 */
export function proseText(md: string): string {
	const lines = stripFrontmatter(md).split('\n');
	const out: string[] = [];
	let fenced = false;
	for (const line of lines) {
		if (/^\s*(```|~~~)/.test(line)) {
			fenced = !fenced;
			continue;
		}
		if (fenced) continue;
		if (/^\s*:::/.test(line)) continue;
		if (/^\s{0,3}#{1,6}(\s|$)/.test(line)) continue;
		if (/^\s*\|/.test(line)) continue;
		const cleaned = line.replace(/`[^`]*`/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, ' ');
		if (cleaned.trim()) out.push(cleaned.trim());
	}
	return out.join(' ').replace(/\s+/g, ' ').trim();
}

/** Split prose into sentences on `.`, `!` and `?` followed by a break. */
export function sentences(text: string): string[] {
	return text
		.split(/(?<=[.!?])\s+/)
		.map((s) => s.trim())
		.filter((s) => s.length > 0);
}

/** The prose a readability check runs on: paragraph text only, list items
 *  dropped, because a bulleted list is not the clause-piled run the guard means. */
function readableProse(md: string): string {
	const lines = stripFrontmatter(md).split('\n');
	const out: string[] = [];
	let fenced = false;
	for (const line of lines) {
		if (/^\s*(```|~~~)/.test(line)) {
			fenced = !fenced;
			continue;
		}
		if (fenced) continue;
		if (/^\s*:::/.test(line)) continue;
		if (/^\s{0,3}#{1,6}(\s|$)/.test(line)) continue;
		if (/^\s*\|/.test(line)) continue;
		if (/^\s*(?:[-*+]|\d+\.)\s/.test(line)) continue;
		const cleaned = line.replace(/`[^`]*`/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, ' ');
		if (cleaned.trim()) out.push(cleaned.trim());
	}
	return out.join(' ').replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------------------
// Guard (a): a term is defined only when the sentence explains it
// ---------------------------------------------------------------------------

export interface InlineFinding {
	path: string;
	section: string;
	term: string;
	/** Bare first use, or linked but with no inline explanation. */
	kind: 'bare' | 'linked-not-explained';
	sentence: string;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isAlias = (definition: string) => /^see\b/i.test(definition.trim());

/** The set of glossary terms the guard enforces: everything except the allowlist,
 *  the aliases, and the recorded follow-up backlog. */
export function enforcedTerms(
	glossary: Record<string, string> = GLOSSARY,
	allowlist: readonly string[] = FIRST_USE_ALLOWLIST,
	followup: readonly string[] = FIRST_USE_FOLLOWUP,
): Set<string> {
	const aliases = Object.keys(glossary).filter((t) => isAlias(glossary[t] ?? ''));
	const excused = new Set<string>([...allowlist, ...aliases, ...followup]);
	return new Set(Object.keys(glossary).filter((t) => !excused.has(t)));
}

/** The alternation that finds a wrapped `[[term]]` or a bare glossary term. */
function termMatcher(terms: readonly string[]): RegExp {
	const ordered = [...terms].sort((a, b) => b.length - a.length);
	const bare = ordered
		.map((t) => escape(t).replace(/\s+/g, '\\s+'))
		.map((t) => `(?<![A-Za-z0-9])${t}(?![A-Za-z0-9])`)
		.join('|');
	return new RegExp(`\\[\\[([^\\]|]+)(?:\\|([^\\]]+))?\\]\\]|(${bare})`, 'gi');
}

/** The sentence of `prose` that contains the match at `index`. */
function sentenceAround(prose: string, index: number, length: number): string {
	let start = 0;
	for (let i = index - 1; i >= 0; i--) {
		if (/[.!?]/.test(prose[i]!) && /\s/.test(prose[i + 1] ?? ' ')) {
			start = i + 1;
			break;
		}
	}
	let end = prose.length;
	for (let i = index + length; i < prose.length; i++) {
		if (/[.!?]/.test(prose[i]!) && (i + 1 >= prose.length || /\s/.test(prose[i + 1]!))) {
			end = i + 1;
			break;
		}
	}
	return prose.slice(start, end).trim();
}

/**
 * Whether the sentence defines the term in place: a definitional cue right after
 * it (`, which`, ` is`, `:`, `(`...), or a naming cue right before it (`called`,
 * `known as`). A popover link alone is not an explanation, so a linked term with
 * no cue is reported.
 */
export function explainsTerm(term: string, sentence: string): boolean {
	const key = escape(term);
	const wrap = new RegExp(`\\[\\[${key}(?:\\|[^\\]]+)?\\]\\]`, 'i').exec(sentence);
	let after: string;
	let before: string;
	if (wrap) {
		after = sentence.slice(wrap.index + wrap[0].length);
		before = sentence.slice(0, wrap.index);
	} else {
		const bare = new RegExp(`(?<![A-Za-z0-9])${key}(?![A-Za-z0-9])`, 'i').exec(sentence);
		if (!bare) return false;
		after = sentence.slice(bare.index + bare[0].length);
		before = sentence.slice(0, bare.index);
	}
	const afterCue =
		/^\s*(?:,|:|\(|is\b|are\b|means\b|meaning\b|which\b|refers to\b|known as\b|called\b)/i;
	const beforeCue = /\b(?:called|known as|defined as|refers to|means)\s*$/i;
	return afterCue.test(after) || beforeCue.test(before);
}

/** One term's first appearance in a fragment. */
interface FirstUse {
	term: string;
	wrapped: boolean;
	index: number;
	length: number;
}

/** Every glossary term's first appearance in `prose`, in order. */
function firstUses(prose: string, matcher: RegExp, byNorm: Map<string, string>): FirstUse[] {
	const out: FirstUse[] = [];
	const seen = new Set<string>();
	for (const m of prose.matchAll(matcher)) {
		const wrapped = m[1] != null;
		const raw = (m[1] ?? m[3] ?? '').trim();
		const term = byNorm.get(raw.toLowerCase().replace(/\s+/g, ' '));
		if (!term || seen.has(term)) continue;
		seen.add(term);
		out.push({ term, wrapped, index: m.index ?? 0, length: m[0].length });
	}
	return out;
}

/**
 * Find, per document, each enforced term whose first use is not explained in the
 * sentence: a bare use, or a `[[term]]` link with no inline gloss. Only documents
 * on the new content model are checked; the old model keeps the wrap-counts rule
 * (first-use.ts).
 */
export function analyzeInlineDefinitions(
	docs: readonly ModelDoc[],
	options: {
		glossary?: Record<string, string>;
		allowlist?: readonly string[];
		followup?: readonly string[];
	} = {},
): InlineFinding[] {
	const glossary = options.glossary ?? GLOSSARY;
	const enforced = enforcedTerms(glossary, options.allowlist, options.followup);
	const byNorm = new Map<string, string>();
	for (const t of Object.keys(glossary)) byNorm.set(t.toLowerCase().replace(/\s+/g, ' '), t);
	const matcher = termMatcher(Object.keys(glossary));

	const findings: InlineFinding[] = [];
	for (const doc of docs) {
		if (!isSectionsTemplate(doc.text)) continue;
		const { hero, sections } = splitRawSections(doc.text);
		const parts = [{ title: 'hero', body: hero }, ...sections];
		const seen = new Set<string>();
		for (const part of parts) {
			const prose = proseText(part.body);
			for (const use of firstUses(prose, matcher, byNorm)) {
				if (seen.has(use.term)) continue;
				seen.add(use.term);
				if (!enforced.has(use.term)) continue;
				const sentence = sentenceAround(prose, use.index, use.length);
				if (explainsTerm(use.term, sentence)) continue;
				findings.push({
					path: doc.path,
					section: part.title,
					term: use.term,
					kind: use.wrapped ? 'linked-not-explained' : 'bare',
					sentence,
				});
			}
		}
	}
	return findings;
}

// ---------------------------------------------------------------------------
// Guard (b): plain language
// ---------------------------------------------------------------------------

/** One sentence that reads as a wall. */
export interface DenseSentence {
	path: string;
	words: number;
	clauses: number;
	sentence: string;
}

export interface PlainLanguageReport {
	dense: DenseSentence[];
	/** Runs of DENSE_RUN or more consecutive dense sentences, one per document. */
	runs: DenseSentence[][];
	/** Documents on the new model that were read. */
	docs: number;
	/** The longest sentence seen, for the report. */
	longest: { path: string; words: number; sentence: string } | null;
	/** The mean sentence length across the documents read. */
	meanWords: number;
}

const wordCount = (s: string) => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
const clauseCount = (s: string) => (s.match(/[,;:]/g) ?? []).length;

/** Whether a sentence is dense: long, or shorter but piled with clauses. */
export function isDenseSentence(sentence: string): boolean {
	const words = wordCount(sentence);
	if (words >= LONG_SENTENCE_WORDS) return true;
	if (words >= CLAUSE_SENTENCE_WORDS && clauseCount(sentence) >= CLAUSE_MARKS) return true;
	return false;
}

/**
 * Flag long or clause-piled sentences across the documents on the new model. It
 * reports the sentences themselves with their counts, the runs of dense sentences
 * that read as one wall, and the mean length, so it is a reading aid rather than a
 * score.
 */
export function analyzePlainLanguage(docs: readonly ModelDoc[]): PlainLanguageReport {
	const dense: DenseSentence[] = [];
	const runs: DenseSentence[][] = [];
	let longest: PlainLanguageReport['longest'] = null;
	let docCount = 0;
	let totalWords = 0;
	let totalSentences = 0;
	for (const doc of docs) {
		if (!isSectionsTemplate(doc.text)) continue;
		docCount++;
		let run: DenseSentence[] = [];
		const closeRun = () => {
			if (run.length >= DENSE_RUN) runs.push(run);
			run = [];
		};
		for (const raw of sentences(readableProse(doc.text))) {
			const words = wordCount(raw);
			if (words === 0) continue;
			totalWords += words;
			totalSentences++;
			if (!longest || words > longest.words) longest = { path: doc.path, words, sentence: raw };
			if (isDenseSentence(raw)) {
				const finding: DenseSentence = {
					path: doc.path,
					words,
					clauses: clauseCount(raw),
					sentence: raw,
				};
				dense.push(finding);
				run.push(finding);
			} else {
				closeRun();
			}
		}
		closeRun();
	}
	return {
		dense,
		runs,
		docs: docCount,
		longest,
		meanWords: totalSentences ? Math.round((totalWords / totalSentences) * 10) / 10 : 0,
	};
}

// ---------------------------------------------------------------------------
// Guard (c): coverage
// ---------------------------------------------------------------------------

export type CoverageIssueKind =
	| 'no-sections'
	| 'no-hero'
	| 'hero-not-first'
	| 'hero-too-short'
	| 'hero-too-long'
	| 'section-without-figure-or-example'
	| 'undefined-term';

export interface CoverageIssue {
	path: string;
	kind: CoverageIssueKind;
	/** The section the issue is in, when it is section-scoped. */
	section?: string;
	detail: string;
}

export interface CoverageReport {
	issues: CoverageIssue[];
	/** Modules on the new model that were checked. */
	modules: number;
}

/**
 * Check one module on the new model: it has sections, a three-to-five sentence
 * hero, each teaching section carries a figure or a worked example, and every
 * named mechanism is defined on first use. Returns its issues, empty when the
 * module holds to the model.
 */
export function coverageIssuesFor(
	doc: ModelDoc,
	inline: readonly InlineFinding[],
): CoverageIssue[] {
	const issues: CoverageIssue[] = [];
	const { hero, sections } = splitRawSections(doc.text);
	const heroMd = heroBody(doc.text);
	if (!heroMd) {
		issues.push({ path: doc.path, kind: 'no-hero', detail: 'no :::hero summary at the top' });
	} else {
		if (!/:::hero\b/.test(hero)) {
			issues.push({
				path: doc.path,
				kind: 'hero-not-first',
				detail: 'the :::hero block is not above the first section',
			});
		}
		const count = sentences(proseText(heroMd)).length;
		if (count < HERO_MIN_SENTENCES) {
			issues.push({
				path: doc.path,
				kind: 'hero-too-short',
				detail: `hero is ${count} sentence(s), under the ${HERO_MIN_SENTENCES}`,
			});
		} else if (count > HERO_MAX_SENTENCES) {
			issues.push({
				path: doc.path,
				kind: 'hero-too-long',
				detail: `hero is ${count} sentence(s), over the ${HERO_MAX_SENTENCES}`,
			});
		}
	}
	if (sections.length === 0) {
		issues.push({ path: doc.path, kind: 'no-sections', detail: 'the module has no ## sections' });
	}
	for (const section of sections) {
		if (isCoverageExempt(section)) continue;
		if (!hasFigure(section) && !hasWorkedExample(section)) {
			issues.push({
				path: doc.path,
				kind: 'section-without-figure-or-example',
				section: section.title,
				detail: 'carries neither a figure nor a worked example',
			});
		}
	}
	for (const finding of inline) {
		if (finding.path !== doc.path) continue;
		issues.push({
			path: doc.path,
			kind: 'undefined-term',
			section: finding.section,
			detail: `"${finding.term}" is used on first use without an inline definition (${finding.kind})`,
		});
	}
	return issues;
}

/** Check every module on the new model in a set of documents. */
export function analyzeCoverage(docs: readonly ModelDoc[]): CoverageReport {
	const inline = analyzeInlineDefinitions(docs);
	const issues: CoverageIssue[] = [];
	let modules = 0;
	for (const doc of docs) {
		if (!isSectionsTemplate(doc.text)) continue;
		modules++;
		issues.push(...coverageIssuesFor(doc, inline));
	}
	return { issues, modules };
}
