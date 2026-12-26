#!/usr/bin/env node
/**
 * The comprehension guard for the prose.
 *
 * A reader should never be stopped by a noun the site never explained at that
 * point, so a glossary term should be linked with `[[term]]` on its first use in
 * a module. This checks that direction: a defined term whose first appearance in
 * a module's prose is bare, not a wrap. glossary.test.ts checks the other
 * direction, a wrapped term that resolves to a definition.
 *
 * Run with `pnpm check:first-use` (needs the TypeScript strip flag to import the
 * glossary and the analyzer). Add `--report` to see the whole picture, including
 * the excused backlog, without failing.
 */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = resolve(ROOT, 'apps/site/src/content');

const lib = (name) => pathToFileURL(resolve(ROOT, 'apps/site/src/lib', name)).href;
const { analyzeFirstUse, FIRST_USE_ALLOWLIST, FIRST_USE_FOLLOWUP } = await import(
	lib('first-use.ts')
);
const { CONTENT_MODEL_ENFORCE, analyzeInlineDefinitions } = await import(lib('content-model.ts'));

const report = process.argv.includes('--report');

async function walk(dir) {
	const out = [];
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		const path = resolve(dir, entry.name);
		if (entry.isDirectory()) out.push(...(await walk(path)));
		else if (entry.name.endsWith('.md')) out.push(path);
	}
	return out;
}

const paths = (await walk(CONTENT_DIR)).sort();
const docs = [];
for (const path of paths) {
	docs.push({ path: relative(ROOT, path), text: await readFile(path, 'utf8') });
}

const result = analyzeFirstUse(docs);
const enforcedViolations = result.violations.filter((v) => result.enforced.includes(v.term));
const modulesWithEnforced = new Set(enforcedViolations.map((v) => v.path));

const followupRanked = [...result.byTerm.entries()]
	.filter(([term]) => result.followup.includes(term))
	.sort((a, b) => b[1].length - a[1].length);

console.log(
	`check-first-use: ${docs.length} documents, ` +
		`${result.enforced.length} terms enforced, ` +
		`${result.allowlisted.length} allowlisted, ` +
		`${result.aliases.length} aliases, ` +
		`${result.followup.length} in the follow-up backlog.`,
);

if (report) {
	console.log(
		`\n${result.byTerm.size} terms have a bare first use somewhere; ` +
			`${modulesWithEnforced.size} of ${docs.length} documents break an enforced term.`,
	);
	console.log('\nTop backlog terms (excused, follow-up):');
	for (const [term, where] of followupRanked.slice(0, 40)) {
		console.log(`  ${String(where.length).padStart(3)}  ${term}`);
	}
	console.log('\nEnforced terms that fail today (must be empty for a green guard):');
	for (const v of enforcedViolations.slice(0, 60)) {
		console.log(`  ${v.path}  ${v.term}  ${v.snippet}`);
	}
	if (enforcedViolations.length === 0) console.log('  (none)');
}

if (enforcedViolations.length && !report) {
	console.error(
		`\ncheck-first-use: ${enforcedViolations.length} bare first use(s) of an enforced term:`,
	);
	for (const v of enforcedViolations) {
		console.error(`  - ${v.path}: "${v.term}" first used bare. ${v.snippet}`);
	}
	console.error(
		'\nWrap the term with [[term]] on first use, or, if the word really is ' +
			'everyday English, add it to FIRST_USE_ALLOWLIST with a reason.',
	);
	process.exit(1);
}

if (enforcedViolations.length === 0) {
	console.log('check-first-use: no enforced term is used bare on first use.');
}

// The inline-definition extension, for modules on the new content model. A term
// there counts as defined only when the sentence explains it, not merely when it
// links to the glossary, so a linked term with no inline gloss is reported too.
const inlineFindings = analyzeInlineDefinitions(docs);
console.log(
	`check-first-use (inline definitions): ${inlineFindings.length} linked-or-bare term(s) ` +
		`used without an inline definition on the new content model.`,
);
if (report) {
	for (const f of inlineFindings) {
		console.log(`  ${f.path} [${f.section}]  "${f.term}"  ${f.kind}  ${f.sentence}`);
	}
	if (!inlineFindings.length) console.log('  (none)');
}
if (inlineFindings.length && CONTENT_MODEL_ENFORCE) {
	console.error(
		`\ncheck-first-use: ${inlineFindings.length} term(s) on the new model used without an ` +
			`inline definition. CONTENT_MODEL_ENFORCE is on, so this fails.`,
	);
	process.exit(1);
}
