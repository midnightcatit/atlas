import { gatedModule } from '$lib/gated-page';
import type { PageLoad } from './$types';

// Gated: the page is not prerendered and its content is not in the build. The
// module page fetches the markdown from the Worker once the session is allowed,
// so nothing of the deep dive reaches an unauthenticated reader.
export const prerender = false;

export const load: PageLoad = () => ({
	module: gatedModule('runtime', 'defend-your-work'),
	gated: true,
});
