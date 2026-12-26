import { resolve } from 'node:path';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { buildSiteIndex } from './src/lib/search-source';

/**
 * The full-text search index, built once at build time and served to the client
 * as one module. It reads the content markdown with Node, indexes it, and hands
 * the browser only the compact index, so no page carries the prose it searches.
 * The index is exposed as `virtual:m2m/search-index`, typed in
 * `src/vite-search.d.ts`, and consumed by `$lib/search`.
 *
 * In dev, editing a content file sends a full reload, so the index a search sees
 * is always the content on disk.
 */
const VIRTUAL_ID = 'virtual:m2m/search-index';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

function searchIndexPlugin(): Plugin {
	let contentDir = '';
	return {
		name: 'm2m-search-index',
		enforce: 'pre',
		configResolved(config) {
			contentDir = resolve(config.root, 'src/content');
		},
		resolveId(id) {
			return id === VIRTUAL_ID ? RESOLVED_ID : null;
		},
		load(id) {
			if (id !== RESOLVED_ID) return null;
			return `export default ${JSON.stringify(buildSiteIndex(contentDir))};`;
		},
		handleHotUpdate(ctx) {
			if (!ctx.file.startsWith(contentDir) || !ctx.file.endsWith('.md')) return;
			const mod = ctx.server.moduleGraph.getModuleById(RESOLVED_ID);
			if (mod) ctx.server.moduleGraph.invalidateModule(mod);
			ctx.server.ws.send({ type: 'full-reload' });
			return [];
		},
	};
}

export default defineConfig({
	plugins: [sveltekit(), searchIndexPlugin()],
	worker: { format: 'es' },
	test: {
		include: ['src/**/*.test.ts', 'worker/**/*.test.ts'],
	},
});
