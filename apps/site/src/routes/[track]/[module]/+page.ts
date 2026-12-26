import { allModules } from '@m2m/curriculum';
import { error } from '@sveltejs/kit';
import { loadDoc } from '$lib/content';
import { isPrivatePath } from '$lib/gated';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

// Every module page is prerendered except the private ones. The runtime track is
// admin only and lives in its own non-prerendered route
// (src/routes/runtime/[module]), so it is left out here: including a private path
// would hand this route an entry that resolves to the static one, and this route
// would try to prerender content the client must not have. loadDoc would return
// null for it anyway, since its markdown is under src/private, outside the glob.
export const entries: EntryGenerator = () =>
	allModules
		.filter((m) => !isPrivatePath(`/${m.track.slug}/${m.slug}`))
		.map((m) => ({ track: m.track.slug, module: m.slug }));

export const load: PageLoad = async ({ params }) => {
	const mod = allModules.find((m) => m.track.slug === params.track && m.slug === params.module);
	if (!mod) error(404, 'No such module');

	const doc = await loadDoc(mod.id);
	return {
		module: mod,
		html: doc?.html ?? null,
		meta: doc?.meta ?? null,
		segments: doc?.segments ?? [],
		headings: doc?.headings ?? [],
		quizzes: doc?.quizzes ?? [],
		hurry: doc?.hurry ?? null,
		beginner: doc?.beginner ?? null,
	};
};
