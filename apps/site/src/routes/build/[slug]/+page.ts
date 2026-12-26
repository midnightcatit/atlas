import { findProject, projects } from '@m2m/curriculum';
import { error } from '@sveltejs/kit';
import { loadProject } from '$lib/content';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => projects.map((p) => ({ slug: p.slug }));

export const load: PageLoad = async ({ params }) => {
	const project = findProject(params.slug);
	if (!project) error(404, 'No such project');

	const doc = await loadProject(project.slug);
	return {
		project,
		meta: doc?.meta ?? null,
		segments: doc?.segments ?? [],
	};
};
