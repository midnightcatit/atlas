import { tracks } from '@m2m/curriculum';
import type { EntryGenerator } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () =>
	['course', ...tracks.map((t) => `track-${t.slug}`)].map((id) => ({ id }));
