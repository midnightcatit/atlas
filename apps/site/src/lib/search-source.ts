/**
 * The build-time half of the site search: it reads the content markdown, works
 * out each document's key, body, and headings, and hands the lot to the pure
 * indexer. It touches the filesystem, so it runs in Node (the Vite plugin and
 * the tests), never in the browser.
 *
 * It reads the same markdown the site renders: module deep dives, system designs,
 * journeys and their concept drill-downs, and the guided projects. The private
 * modules live outside this tree, in src/private, so gated prose never enters the
 * index, the same way it never enters the client bundle.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { parseFrontmatter } from './frontmatter';
import { renderMarkdown } from './render';
import { buildIndex, type IndexInput, type SearchIndex } from './search-core';

/** Prepare one document: strip its front-matter, and collect its section headings. */
export function prepareDoc(key: string, raw: string): IndexInput {
	const { body } = parseFrontmatter(raw);
	const headings = renderMarkdown(body).headings.map((h) => ({ id: h.id, text: h.text }));
	return { key, body, headings };
}

/** The markdown files directly under a directory, by file name, ignoring others. */
function mdFiles(dir: string): string[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir)
		.filter((name) => name.endsWith('.md'))
		.sort()
		.map((name) => resolve(dir, name));
}

/** The sub-directories of a directory, by name. */
function subdirs(dir: string): string[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => resolve(dir, entry.name))
		.sort();
}

/** The file name without its directory or `.md` extension: the slug, or the id. */
function stem(path: string): string {
	return basename(path).replace(/\.md$/, '');
}

/**
 * Read every content file the search covers and build the index. The keys are
 * short handles ("m:08", "d:url-shortener", "jc:saas:redis-cache") that the client
 * turns back into a title and a link from the curriculum.
 */
export function buildSiteIndex(contentDir: string): SearchIndex {
	const inputs: IndexInput[] = [];
	const add = (path: string, key: string) =>
		inputs.push(prepareDoc(key, readFileSync(path, 'utf8')));

	for (const file of mdFiles(contentDir)) add(file, `m:${stem(file)}`);
	for (const file of mdFiles(resolve(contentDir, 'design'))) add(file, `d:${stem(file)}`);
	for (const file of mdFiles(resolve(contentDir, 'journeys'))) add(file, `j:${stem(file)}`);
	for (const dir of subdirs(resolve(contentDir, 'journeys'))) {
		for (const file of mdFiles(dir)) add(file, `jc:${basename(dir)}:${stem(file)}`);
	}
	for (const file of mdFiles(resolve(contentDir, 'build'))) add(file, `b:${stem(file)}`);

	return buildIndex(inputs);
}
