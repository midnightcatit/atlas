import { allModules } from '@m2m/curriculum';
import { error } from '@sveltejs/kit';
import { loadDoc } from '$lib/content';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () =>
	allModules.map((m) => ({ track: m.track.slug, module: m.slug }));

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
	};
};
