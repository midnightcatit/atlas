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
		prerender: {
			entries: ['*'],
			// The glossary term route is dynamic and prerendered from the term pages
			// under content/terms. While that directory is empty there is nothing to
			// crawl, so the route is unseen; allow that one route and fail on any
			// other, so a genuinely unrouted page still breaks the build.
			handleUnseenRoutes: ({ routes }) => {
				const unexpected = routes.filter((id) => id !== '/glossary/[slug]');
				if (unexpected.length > 0) {
					throw new Error(`unseen prerenderable routes: ${unexpected.join(', ')}`);
				}
			},
		},
	},
};

export default config;
