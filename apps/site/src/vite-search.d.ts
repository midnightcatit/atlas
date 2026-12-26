/**
 * The type of the build-time search index. The Vite plugin in `vite.config.ts`
 * provides `virtual:m2m/search-index`; this declares it so the client and
 * `svelte-check` know its shape. See `$lib/search-core` for the index types.
 */
declare module 'virtual:m2m/search-index' {
	import type { SearchIndex } from './lib/search-core';
	const index: SearchIndex;
	export default index;
}
