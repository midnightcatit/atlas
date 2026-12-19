import { allModules } from '@m2m/curriculum';
import { error } from '@sveltejs/kit';
import { loadDoc } from '$lib/content';
import { isGatedPath } from '$lib/gated';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

// Every module page is prerendered except the gated ones. Those live in their own
// non-prerendered routes (src/routes/runtime/<slug>), so they are left out here:
// including a gated path would hand this route an entry that resolves to the
// static one, and this route would try to prerender content the client must not
// have. loadDoc would return null for them anyway, since their markdown is not in
// the client glob.
export const entries: EntryGenerator = () =>
	allModules
		.filter((m) => !isGatedPath(`/${m.track.slug}/${m.slug}`))
		.map((m) => ({ track: m.track.slug, module: m.slug }));

export const load: PageLoad = ({ params }) => {
	const mod = allModules.find((m) => m.track.slug === params.track && m.slug === params.module);
	if (!mod) error(404, 'No such module');

	const doc = loadDoc(mod.id);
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
