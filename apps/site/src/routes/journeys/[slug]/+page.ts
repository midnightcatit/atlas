import { findJourney, journeys } from '@m2m/curriculum';
import { error } from '@sveltejs/kit';
import { loadJourney } from '$lib/content';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => journeys.map((j) => ({ slug: j.slug }));

export const load: PageLoad = async ({ params }) => {
	const journey = findJourney(params.slug);
	if (!journey) error(404, 'No such journey');

	const doc = await loadJourney(journey.slug);
	return {
		journey,
		meta: doc?.meta ?? null,
		segments: doc?.segments ?? [],
		headings: doc?.headings ?? [],
	};
};
