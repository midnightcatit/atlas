import { allModules, journeys, designs } from '@m2m/curriculum';
import { loadDoc, loadJourney, loadDesign } from '$lib/content';
import type { PageLoad } from './$types';

export const prerender = true;

/** One self-check question, collected from a module, journey or design. */
export interface ReviewCheck {
	/** A stable key for the card: a hash of the question text. */
	key: string;
	/** The question, tags stripped. */
	question: string;
	/** The answer, tags stripped. */
	answer: string;
	/** Where it came from, e.g. "Module 16 · Measuring time". */
	label: string;
	/** The page it lives on. */
	href: string;
	/** The filter bucket: a track slug, "journeys" or "designs". */
	track: string;
	/** The bucket shown on the chip. */
	trackLabel: string;
}

/** The disclosure the content renderer emits for a self-check. */
const CHECK_RE =
	/<details class="check"><summary>([\s\S]*?)<\/summary><div class="check-body">([\s\S]*?)<\/div><\/details>/g;

/** Decode the few entities the renderer emits, so the index shows plain text. */
function decodeEntities(text: string): string {
	return text
		.replace(/&#39;|&#x27;/g, "'")
		.replace(/&quot;|&#34;/g, '"')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&')
		.replace(/&nbsp;/g, ' ');
}

/** Reduce rendered html to its visible text. */
function stripTags(html: string): string {
	return decodeEntities(html.replace(/<[^>]+>/g, ' '))
		.replace(/\s+/g, ' ')
		.trim();
}

/** A stable key for a question, so the same text always maps to one card. */
function keyFor(text: string): string {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return (h >>> 0).toString(36);
}

/** Pull every self-check out of one rendered document. */
function checksIn(
	html: string,
	label: string,
	href: string,
	track: string,
	trackLabel: string
): ReviewCheck[] {
	const out: ReviewCheck[] = [];
	for (const match of html.matchAll(CHECK_RE)) {
		const question = stripTags(match[1] ?? '');
		if (!question) continue;
		out.push({
			key: keyFor(question),
			question,
			answer: stripTags(match[2] ?? ''),
			label,
			href,
			track,
			trackLabel,
		});
	}
	return out;
}

/**
 * Walk every module, journey and design, collect the self-check questions from
 * each, and return the whole index as page data. The page prerenders this at
 * build time, so the browser only has to read the schedule.
 */
export const load: PageLoad = () => {
	const index: ReviewCheck[] = [];
	const seen = new Set<string>();

	const add = (items: ReviewCheck[]) => {
		for (const item of items) {
			if (seen.has(item.key)) continue;
			seen.add(item.key);
			index.push(item);
		}
	};

	for (const mod of allModules) {
		const doc = loadDoc(mod.id);
		if (!doc) continue;
		add(
			checksIn(
				doc.html,
				`Module ${mod.id} · ${mod.title}`,
				`/${mod.track.slug}/${mod.slug}`,
				mod.track.slug,
				mod.track.title
			)
		);
	}

	for (const journey of journeys) {
		const doc = loadJourney(journey.slug);
		if (!doc) continue;
		add(checksIn(doc.html, `Journey · ${journey.title}`, `/journeys/${journey.slug}`, 'journeys', 'Journeys'));
	}

	for (const design of designs) {
		const doc = loadDesign(design.slug);
		if (!doc) continue;
		add(
			checksIn(
				doc.html,
				`Design · ${design.title}`,
				`/design/${design.slug}`,
				'designs',
				'System designs'
			)
		);
	}

	return { index };
};
