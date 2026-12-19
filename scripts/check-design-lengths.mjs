#!/usr/bin/env node
/**
 * The digestibility gate for the design pages.
 *
 * A reader who was never handed the mental model needs one idea per panel. This
 * check fails when a spine panel on the new design template crosses the word
 * budget, so a panel stays a panel and never becomes a wall. It reads the two
 * sources a spine panel comes from:
 *
 *   - the `## ` sections of a design's markdown (requirements, core entities,
 *     API, high-level design, final design), and
 *   - the deep-dive rungs (`levels[].text`) held in the curriculum data.
 *
 * Only designs on the new template are checked: a design opts in by carrying a
 * `graph`, and every design without one stays on the old page and is ignored.
 *
 * Run with `pnpm check:design-lengths` (the script needs the TypeScript strip
 * flag to import the curriculum data).
 */
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET = 120;
const CONTENT_DIR = resolve(ROOT, 'apps/site/src/content/design');
const DESIGNS_MODULE = resolve(ROOT, 'packages/curriculum/src/designs.ts');

/** Strip the parts of a panel that are not prose, then count the words left. */
function countWords(text) {
	const stripped = text
		// Fenced and inline code is data, not prose.
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/`[^`]*`/g, ' ')
		// The authored reading registers (`:::hurry`, `:::beginner`) are complete
		// reads of their own, not spine panels: the register guard measures them by
		// their own rule, so a spine panel's budget counts the panel alone.
		.replace(/:::hurry(?:\[[^\]]*\])?\n[\s\S]*?\n:::/g, ' ')
		.replace(/:::beginner(?:\[[^\]]*\])?\n[\s\S]*?\n:::/g, ' ')
		// Directives (`:::figure[slug]`, `:::plain[...]`, the closing `:::`).
		.replace(/^\s*:::[^\n]*$/gm, ' ')
		// Figure markers that survive rendering.
		.replace(/<!--figure:[a-z0-9-]+-->/g, ' ')
		// Inline terms: keep the shown label, drop the markup.
		.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, key, label) => (label ?? key).trim());
	return stripped.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

/** The markdown body, with any front-matter removed. */
function bodyOf(md) {
	const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(md);
	return m ? md.slice(m[0].length) : md;
}

/** The `## ` sections of a body, each with its title and raw text. A `## ` line
 *  inside a fenced code block is not a section boundary, matching the renderer. */
function sections(body) {
	const out = [];
	let title = '(intro)';
	let buf = [];
	let fenced = false;
	const flush = () => {
		if (buf.join('').trim()) out.push({ title, text: buf.join('\n') });
		buf = [];
	};
	for (const line of body.split('\n')) {
		if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
		const h = fenced ? null : /^##\s+(.+?)\s*$/.exec(line);
		if (h) {
			flush();
			title = h[1];
		} else {
			buf.push(line);
		}
	}
	flush();
	return out;
}

const { templatedDesigns } = await import(pathToFileURL(DESIGNS_MODULE).href);
const targets = templatedDesigns();

if (targets.length === 0) {
	console.log('check-design-lengths: no designs on the new template yet, nothing to check.');
	process.exit(0);
}

const failures = [];

for (const design of targets) {
	let md;
	try {
		md = await readFile(resolve(CONTENT_DIR, `${design.slug}.md`), 'utf8');
	} catch {
		failures.push(`${design.slug}: no content file at content/design/${design.slug}.md`);
		continue;
	}

	for (const section of sections(bodyOf(md))) {
		const words = countWords(section.text);
		if (words > BUDGET) {
			failures.push(`${design.slug} / "${section.title}": ${words} words (budget ${BUDGET})`);
		}
	}

	for (const level of design.levels ?? []) {
		const words = countWords(level.text);
		if (words > BUDGET) {
			failures.push(`${design.slug} / rung "${level.rung}": ${words} words (budget ${BUDGET})`);
		}
	}
}

if (failures.length) {
	console.error(
		`check-design-lengths: ${failures.length} panel(s) over the ${BUDGET}-word budget:`,
	);
	for (const f of failures) console.error(`  - ${f}`);
	process.exit(1);
}

console.log(
	`check-design-lengths: ${targets.length} design(s) on the new template, every panel under ${BUDGET} words.`,
);
