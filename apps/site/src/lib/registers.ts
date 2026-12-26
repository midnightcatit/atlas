/**
 * The register guard.
 *
 * The module and design pages offer three reading registers: the full read, an
 * in-a-hurry read and a from-zero read. The last two are authored reads of their
 * own, each a complete, self-contained read of the document. A document carries
 * one `:::hurry[...]` block and one `:::beginner[...]` block; when it carries
 * neither for a register, that register shows the full read rather than a thinned
 * subset of it (see the pages).
 *
 * This guard keeps the backfill honest. It lists, with counts, every module and
 * design that is missing `:::hurry` or `:::beginner`, or whose block is under its
 * minimum length (hurry 150 words, beginner 200 words). It runs in report mode
 * today: the content backfill lands after this mechanism, so a missing block is
 * not yet a build failure.
 *
 * THE SWITCH. `REGISTER_GUARD_ENFORCE` below is the single switch. Set it to
 * `true` to turn the guard from a report into a gate: a missing or short block
 * then fails `pnpm check:registers` and the registers test. That is the one line
 * to flip when the backfill is done. Nothing else needs to change.
 *
 * The analyzers are pure and read raw markdown, so they run in a node script
 * (`scripts/check-registers.mjs`) and in the colocated test without rendering.
 */

/** The single switch: false is report mode (does not fail), true is enforcing. */
export const REGISTER_GUARD_ENFORCE = true;

/** The minimum word counts a register block must reach to count as a full read. */
export const HURRY_MIN_WORDS = 150;
export const BEGINNER_MIN_WORDS = 200;

export type RegisterKind = 'hurry' | 'beginner';
export type DocKind = 'module' | 'design';

export interface RegisterDoc {
	/** Path shown in the report, e.g. "content/12.md". */
	path: string;
	kind: DocKind;
	/** The raw markdown, front matter included. */
	text: string;
}

export interface RegisterFinding {
	path: string;
	kind: DocKind;
	register: RegisterKind;
	reason: 'missing' | 'under-length';
	/** The block's word count, only for `under-length`. */
	words?: number;
	/** The minimum it fell short of, only for `under-length`. */
	min?: number;
}

export interface RegisterReport {
	findings: RegisterFinding[];
	/** Total findings, the number the guard acts on when enforcing. */
	count: number;
	/** Modules and designs scanned. */
	modules: number;
	designs: number;
	/** Documents skipped because they are on the new content model. */
	migrated: number;
	missingHurry: number;
	missingBeginner: number;
	shortHurry: number;
	shortBeginner: number;
	modulesMissing: number;
	designsMissing: number;
}

/** The markdown body, with any front matter removed. */
export function stripFrontmatter(md: string): string {
	const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(md);
	return m ? md.slice(m[0].length) : md;
}

/**
 * Whether a document is on the new content model (front matter `template:
 * sections`). Such a module is one read of a chapter of collapsible sections, so
 * it carries no `:::hurry` or `:::beginner` register reads and this guard skips
 * it. The migration is per module; a document without the flag keeps the old
 * toggled reads and is still checked here. See docs/content-model.md.
 */
export function isSectionsTemplate(md: string): boolean {
	const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(md);
	if (!m) return false;
	return /^\s*template:\s*sections\s*$/m.test(m[1]!);
}

/**
 * The body of the first `:::hurry[...]` or `:::beginner[...]` block, or null when
 * the document carries none. The optional title is ignored; only the body counts.
 */
export function extractRegisterBody(md: string, kind: RegisterKind): string | null {
	const re = new RegExp(`:::${kind}(?:\\[[^\\]]*\\])?\\n([\\s\\S]*?)\\n:::`);
	const m = re.exec(md);
	return m ? m[1]!.trim() : null;
}

/** Count the prose words in a block: code, directive lines and term markup out. */
export function countWords(text: string): number {
	const stripped = text
		// Fenced and inline code is data, not prose.
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/`[^`]*`/g, ' ')
		// Directive lines (`:::figure[slug]`, the closing `:::`).
		.replace(/^\s*:::[^\n]*$/gm, ' ')
		// Inline terms: keep the shown label, drop the markup.
		.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, key: string, label?: string) =>
			(label ?? key).trim(),
		);
	return stripped.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

/** The minimum a register block must reach, by kind. */
export function minFor(kind: RegisterKind): number {
	return kind === 'hurry' ? HURRY_MIN_WORDS : BEGINNER_MIN_WORDS;
}

/** Every `:::figure[slug]` slug in a document, in order. */
export function figureSlugs(md: string): string[] {
	return [...md.matchAll(/^:::\s*figure\[([a-z0-9-]+)\]/gm)].map((m) => m[1]!);
}

/** Whether a document carries a `:::click` panel. */
export function hasClick(md: string): boolean {
	return /:::click(?:\[[^\]]*\])?\n[\s\S]*?\n:::/.test(md);
}

/** The word counts a document's reads show: the whole body, or one block. */
export function registerWordCounts(md: string): {
	full: number;
	hurry: number | null;
	beginner: number | null;
} {
	const hurry = extractRegisterBody(md, 'hurry');
	const beginner = extractRegisterBody(md, 'beginner');
	return {
		full: countWords(stripFrontmatter(md)),
		hurry: hurry == null ? null : countWords(hurry),
		beginner: beginner == null ? null : countWords(beginner),
	};
}

/** Scan documents for missing or short register blocks, with counts. */
export function analyzeRegisters(docs: readonly RegisterDoc[]): RegisterReport {
	const findings: RegisterFinding[] = [];
	let modules = 0;
	let designs = 0;
	let migrated = 0;
	let missingHurry = 0;
	let missingBeginner = 0;
	let shortHurry = 0;
	let shortBeginner = 0;
	let modulesMissing = 0;
	let designsMissing = 0;

	for (const doc of docs) {
		// A module on the new content model is one read, with no register toggle,
		// so the missing reads are expected and it is not a finding here.
		if (isSectionsTemplate(doc.text)) {
			migrated++;
			continue;
		}
		if (doc.kind === 'module') modules++;
		else designs++;

		let anyMissing = false;
		for (const kind of ['hurry', 'beginner'] as const) {
			const body = extractRegisterBody(doc.text, kind);
			if (body == null) {
				findings.push({ path: doc.path, kind: doc.kind, register: kind, reason: 'missing' });
				if (kind === 'hurry') missingHurry++;
				else missingBeginner++;
				anyMissing = true;
			} else {
				const words = countWords(body);
				const min = minFor(kind);
				if (words < min) {
					findings.push({
						path: doc.path,
						kind: doc.kind,
						register: kind,
						reason: 'under-length',
						words,
						min,
					});
					if (kind === 'hurry') shortHurry++;
					else shortBeginner++;
				}
			}
		}
		if (anyMissing) {
			if (doc.kind === 'module') modulesMissing++;
			else designsMissing++;
		}
	}

	return {
		findings,
		count: findings.length,
		modules,
		designs,
		migrated,
		missingHurry,
		missingBeginner,
		shortHurry,
		shortBeginner,
		modulesMissing,
		designsMissing,
	};
}
