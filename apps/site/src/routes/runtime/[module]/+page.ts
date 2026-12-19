import { gatedModule } from '$lib/gated-page';
import type { PageLoad } from './$types';

// Admin only: the whole runtime track is material about the author's own work,
// so every module of it is private. The route is not prerendered and its content
// is not in the build; the module page fetches the markdown from the Worker once
// the session is an admin, so nothing of the deep dive reaches a reader who is
// not, and the track's text is in no client chunk.
export const prerender = false;

export const load: PageLoad = ({ params }) => ({
	module: gatedModule('runtime', params.module),
	gated: true,
});
