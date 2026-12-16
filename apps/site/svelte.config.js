import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		// The fallback becomes 404.html: every real route is prerendered, so the only
		// thing that ever hits it is an unknown URL, and the host serves the error
		// page for those (Cloudflare Pages and GitHub Pages both do).
		adapter: adapter({ fallback: '404.html' }),
		prerender: { entries: ['*'] },
	},
};

export default config;
