#!/usr/bin/env node
/**
 * The content-model guards, run from the command line.
 *
 * A module on the new content model (front matter `template: sections`) is one
 * read of a chapter of collapsible sections, with a hero summary and no toggle.
 * This scans the modules and reports three things, for the modules on the new
 * template only:
 *
 *   - inline definitions: a term whose first use is bare, or linked with no inline
 *     gloss in the sentence;
 *   - plain language: long or clause-piled sentences, with their counts and the
 *     mean sentence length;
 *   - coverage: sections, a three-to-five sentence hero, a figure or a worked
 *     example in each teaching section, and every named mechanism defined first.
 *
 * It is in REPORT MODE: the single switch is `CONTENT_MODEL_ENFORCE` in
 * apps/site/src/lib/content-model.ts. Set it to true to make this command (and the
 * content-model test) fail on any issue. See docs/content-model.md.
 *
 * Run with `pnpm check:content-model`. Add `--report` to list every finding. Add
 * `--module <id>` to evaluate one module on its own.
 *
 * Needs the TypeScript strip flag to import the analyzers.
 */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = resolve(ROOT, 'apps/site/src/content');
const PRIVATE = resolve(ROOT, 'apps/site/src/private');

const lib = pathToFileURL(resolve(ROOT, 'apps/site/src/lib/content-model.ts')).href;
const { CONTENT_MODEL_ENFORCE, analyzeCoverage, analyzeInlineDefinitions, analyzePlainLanguage } =
	await import(lib);

const report = process.argv.includes('--report');
const hasModuleArg = process.argv.includes('--module');
const moduleArg = process.argv[process.argv.indexOf('--module') + 1];

const mdFiles = async (dir) =>
	(await readdir(dir).catch(() => []))
		.filter((f) => f.endsWith('.md'))
		.sort()
		.map((f) => resolve(dir, f));

async function loadOne(id) {
	for (const dir of [CONTENT, PRIVATE]) {
		try {
			const text = await readFile(resolve(dir, `${id}.md`), 'utf8');
			return { path: `${id}.md`, text };
		} catch {
			// Try the next directory.
		}
	}
	return null;
}

if (hasModuleArg) {
	const doc = await loadOne(moduleArg);
	if (!doc) {
		console.error(`check-content-model: no content file for module ${moduleArg}.`);
		process.exit(1);
	}
	const coverage = analyzeCoverage([doc]);
	const inline = analyzeInlineDefinitions([doc]);
	const plain = analyzePlainLanguage([doc]);
	console.log(`check-content-model: module ${moduleArg}`);
	if (coverage.modules === 0) {
		console.log('  not on the new content model (no `template: sections`); nothing to check.');
		process.exit(0);
	}
	console.log(`  coverage issues: ${coverage.issues.length}`);
	for (const issue of coverage.issues) {
		console.log(
			`    - ${issue.kind}${issue.section ? ` [${issue.section}]` : ''}: ${issue.detail}`,
		);
	}
	console.log(`  undefined-on-first-use terms: ${inline.length}`);
	console.log(
		`  plain language: mean ${plain.meanWords} words/sentence, ` +
			`${plain.dense.length} dense sentence(s), ${plain.runs.length} piled run(s)` +
			(plain.longest ? `, longest ${plain.longest.words} words` : ''),
	);
	for (const d of plain.dense) console.log(`    - ${d.words}w/${d.clauses} clauses: ${d.sentence}`);
	for (const run of plain.runs) console.log(`    run of ${run.length} dense sentences`);
	process.exit(0);
}

const docs = [];
for (const dir of [CONTENT, PRIVATE]) {
	for (const p of await mdFiles(dir)) {
		const rel = dir === CONTENT ? 'content' : 'private';
		docs.push({ path: `${rel}/${p.split('/').pop()}`, text: await readFile(p, 'utf8') });
	}
}

const coverage = analyzeCoverage(docs);
const inline = analyzeInlineDefinitions(docs);
const plain = analyzePlainLanguage(docs);

console.log(
	`check-content-model: ${coverage.modules} module(s) on the new content model of ${docs.length} scanned.`,
);
console.log(`  coverage issues: ${coverage.issues.length}`);
console.log(`  undefined-on-first-use terms: ${inline.length}`);
console.log(
	`  plain language: mean ${plain.meanWords} words/sentence, ${plain.dense.length} dense sentence(s), ${plain.runs.length} piled run(s).`,
);

const total = coverage.issues.length + inline.length + plain.dense.length;

if (report) {
	console.log('\nCoverage issues:');
	for (const issue of coverage.issues) {
		console.log(
			`  ${issue.path}  ${issue.kind}${issue.section ? ` [${issue.section}]` : ''}  ${issue.detail}`,
		);
	}
	if (!coverage.issues.length) console.log('  (none)');
	console.log('\nUndefined terms on first use:');
	for (const f of inline) {
		console.log(`  ${f.path} [${f.section}]  "${f.term}"  ${f.kind}  ${f.sentence}`);
	}
	if (!inline.length) console.log('  (none)');
	console.log('\nDense sentences:');
	for (const d of plain.dense) {
		console.log(`  ${d.path}  ${d.words}w, ${d.clauses} clauses  ${d.sentence}`);
	}
	if (!plain.dense.length) console.log('  (none)');
	console.log('\nPiled runs (three or more dense sentences in a row):');
	for (const run of plain.runs) {
		console.log(`  ${run[0].path}  a run of ${run.length}`);
	}
	if (!plain.runs.length) console.log('  (none)');
}

if (CONTENT_MODEL_ENFORCE && total) {
	console.error(
		`\ncheck-content-model: ${total} finding(s). CONTENT_MODEL_ENFORCE is on, so this fails.`,
	);
	process.exit(1);
}

if (!CONTENT_MODEL_ENFORCE) {
	console.log(
		`check-content-model: report mode (CONTENT_MODEL_ENFORCE = false in ` +
			`lib/content-model.ts); ${total} finding(s) reported, none fatal.`,
	);
}
