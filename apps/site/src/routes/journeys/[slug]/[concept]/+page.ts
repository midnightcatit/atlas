import { findJourney, journeys } from '@m2m/curriculum';
import { error } from '@sveltejs/kit';
import { loadJourneyConcept } from '$lib/content';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () =>
	journeys.flatMap((j) => j.concepts.map((c) => ({ slug: j.slug, concept: c.slug })));

export const load: PageLoad = async ({ params }) => {
	const journey = findJourney(params.slug);
	const concept = journey?.concepts.find((c) => c.slug === params.concept);
	if (!journey || !concept) error(404, 'No such concept');

	const doc = await loadJourneyConcept(journey.slug, concept.slug);
	return {
		journey,
		concept,
		meta: doc?.meta ?? null,
		segments: doc?.segments ?? [],
	};
};
