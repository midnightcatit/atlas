#!/usr/bin/env node
/**
 * The register guard, run from the command line.
 *
 * The module and design pages offer three reading registers. The in-a-hurry read
 * and the from-zero read are authored reads of their own (`:::hurry` and
 * `:::beginner`), not filters over the deep dive. This scans every module and
 * design and reports, with counts, which are missing a block, or whose block is
 * under its minimum length.
 *
 * It is in REPORT MODE: a missing block is printed, not failed, because the
 * content backfill runs after this mechanism lands. The single switch is
 * `REGISTER_GUARD_ENFORCE` in `apps/site/src/lib/registers.ts`; set it to true to
 * make this command (and the registers test) fail on a missing or short block.
 *
 * Run with `pnpm check:registers`. Add `--report` to list every finding. Add
 * `--module <id>` to headless-check one module: it prints the word count each of
 * the three registers shows, which blocks it carries, and whether the no-block
 * fallback applies.
 *
 * Needs the TypeScript strip flag to import the analyzer.
 */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = resolve(ROOT, 'apps/site/src/content');
const PRIVATE = resolve(ROOT, 'apps/site/src/private');
const DESIGN = resolve(CONTENT, 'design');

const lib = pathToFileURL(resolve(ROOT, 'apps/site/src/lib/registers.ts')).href;
const {
	REGISTER_GUARD_ENFORCE,
	analyzeRegisters,
	extractRegisterBody,
	countWords,
	figureSlugs,
	hasClick,
	isSectionsTemplate,
	registerWordCounts,
	stripFrontmatter,
	HURRY_MIN_WORDS,
	BEGINNER_MIN_WORDS,
} = await import(lib);

const report = process.argv.includes('--report');
const moduleArg = process.argv[process.argv.indexOf('--module') + 1];
const hasModuleArg = process.argv.includes('--module');

const mdFiles = async (dir) =>
	(await readdir(dir).catch(() => []))
		.filter((f) => f.endsWith('.md'))
		.sort()
		.map((f) => resolve(dir, f));

if (hasModuleArg) {
	const id = moduleArg;
	const path = resolve(CONTENT, `${id}.md`);
	let text;
	try {
		text = await readFile(path, 'utf8');
	} catch {
		text = await readFile(resolve(PRIVATE, `${id}.md`), 'utf8');
	}
	const counts = registerWordCounts(text);
	const sections = isSectionsTemplate(text);
	console.log(`register headless check: module ${id}`);
	if (sections) {
		console.log(
			'  new content model: one read of collapsible sections; register reads not required.',
		);
	}
	const hurry = extractRegisterBody(text, 'hurry');
	const beginner = extractRegisterBody(text, 'beginner');
	const figs = figureSlugs(text);
	const click = hasClick(text);
	const read = (has) => (has ? 'authored read' : 'FULL READ (no block, fallback)');
	console.log(`register headless check: module ${id}`);
	console.log(`  full read:      ${counts.full} words`);
	console.log(`  in a hurry:     ${counts.hurry ?? counts.full} words (${read(hurry != null)})`);
	console.log(
		`  like I'm new:   ${counts.beginner ?? counts.full} words (${read(beginner != null)})`,
	);
	console.log(
		`  figures:        ${figs.length} (${figs.join(', ') || 'none'}); click panel: ${click ? 'yes' : 'no'}`,
	);
	console.log(`  minimums:       hurry ${HURRY_MIN_WORDS}, beginner ${BEGINNER_MIN_WORDS}`);
	process.exit(0);
}

const docs = [];
for (const p of await mdFiles(CONTENT)) {
	docs.push({
		path: `content/${p.split('/').pop()}`,
		kind: 'module',
		text: await readFile(p, 'utf8'),
	});
}
for (const p of await mdFiles(PRIVATE)) {
	docs.push({
		path: `private/${p.split('/').pop()}`,
		kind: 'module',
		text: await readFile(p, 'utf8'),
	});
}
for (const p of await mdFiles(DESIGN)) {
	docs.push({
		path: `content/design/${p.split('/').pop()}`,
		kind: 'design',
		text: await readFile(p, 'utf8'),
	});
}

const r = analyzeRegisters(docs);

console.log(
	`check-registers: ${r.modules} module(s) and ${r.designs} design(s) scanned ` +
		`(minimums: hurry ${HURRY_MIN_WORDS}, beginner ${BEGINNER_MIN_WORDS}).`,
);
console.log(`  on the new content model (skipped): ${r.migrated} document(s).`);
console.log(`  missing :::hurry ${r.missingHurry}, missing :::beginner ${r.missingBeginner}`);
console.log(`  under-length :::hurry ${r.shortHurry}, under-length :::beginner ${r.shortBeginner}`);
console.log(
	`  documents missing at least one block: ${r.modulesMissing} module(s), ${r.designsMissing} design(s).`,
);

if (report) {
	console.log('\nEvery finding:');
	for (const f of r.findings) {
		const detail = f.reason === 'missing' ? 'missing' : `${f.words} words (min ${f.min})`;
		console.log(`  ${f.path}  ${f.register}  ${detail}`);
	}
}

if (REGISTER_GUARD_ENFORCE && r.count) {
	console.error(
		`\ncheck-registers: ${r.count} register finding(s). REGISTER_GUARD_ENFORCE is on, so this fails.`,
	);
	process.exit(1);
}

if (!REGISTER_GUARD_ENFORCE) {
	console.log(
		`check-registers: report mode (REGISTER_GUARD_ENFORCE = false in lib/registers.ts); ` +
			`${r.count} finding(s) reported, none fatal.`,
	);
}
