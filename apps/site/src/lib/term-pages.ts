/**
 * Which glossary terms have a page of their own. The term pages live as markdown
 * under content/terms, one file per slug, so the file names alone tell us which
 * keys are paged. The atlas reads this to send a row to the term's page when it
 * has one, and to the index otherwise.
 *
 * Kept apart from `term-index.ts` on purpose: that module reads and renders every
 * markdown file the site has, and the atlas does not need any of that to build a
 * link. Only the glob's keys are read here, never the file bodies.
 */
import { GLOSSARY } from './glossary';

const pageFiles = import.meta.glob('../content/terms/*.md', { query: '?raw', import: 'default' });

/** Resolve a page slug to the glossary key it names, or null when it names none. */
export function keyForSlug(slug: string): string | null {
	const lower = slug.trim().toLowerCase();
	if (lower in GLOSSARY) return lower;
	const spaced = lower.replace(/-/g, ' ');
	if (spaced in GLOSSARY) return spaced;
	return null;
}

/** The page slug for each glossary key that has one, keyed by the glossary key. */
export const TERM_PAGE_SLUGS: Map<string, string> = (() => {
	const map = new Map<string, string>();
	for (const path of Object.keys(pageFiles)) {
		const slug = path.slice(path.lastIndexOf('/') + 1).replace(/\.md$/, '');
		const key = keyForSlug(slug);
		if (key) map.set(key, slug);
	}
	return map;
})();
