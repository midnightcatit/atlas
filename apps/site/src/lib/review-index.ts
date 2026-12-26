import { designs, journeys, type PlacedModule } from '@m2m/curriculum';
import {
	loadDoc,
	loadJourney,
	registerReadSegments,
	type Quiz,
	type Segment,
} from '$lib/content';
import { loadDesign } from '$lib/design';

/**
 * The index of self-check questions behind the review page, built from the
 * modules, journeys and designs the reader may see. It is built on the client so
 * the private pages' questions never enter the prerendered data: the page then
 * shows exactly the set the session is allowed, and a reader without one never
 * has the private pages named in their questions or links.
 *
 * It carries two kinds of item: a quiz (a question, options, one correct, an
 * explanation) and a self-check (a question and an answer revealed on click). A
 * drill reads the structured fields; the review page reads the flattened answer.
 */

/** One self-check question, collected from a module, journey or design. */
export interface ReviewCheck {
	/** A stable key for the card: a hash of the question text. */
	key: string;
	/** Which kind of item this is: a quiz with options, or a self-check. */
	kind: 'quiz' | 'check';
	/** The question, tags stripped. */
	question: string;
	/** The answer, tags stripped. A quiz's is the correct option with its explanation. */
	answer: string;
	/** A quiz's options, rendered html, in order. Empty for a self-check. */
	options: string[];
	/** A quiz's correct option index, or -1 for a self-check or a malformed quiz. */
	correct: number;
	/** A quiz's explanation, rendered html. Empty for a self-check. */
	explain: string;
	/**
	 * The source document's in-a-hurry read, as ordered segments (prose and any
	 * figures), or an empty array when the source carries none. It is context for
	 * a hint, never the answer. The drill renders the segments so a figure inside
	 * the read draws its component in the hint.
	 */
	hint: Segment[];
	/** Where it came from, e.g. "Module 22 · Measuring time". */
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
	hint: Segment[],
	label: string,
	href: string,
	track: string,
	trackLabel: string,
): ReviewCheck[] {
	const out: ReviewCheck[] = [];
	for (const match of html.matchAll(CHECK_RE)) {
		const question = stripTags(match[1] ?? '');
		if (!question) continue;
		out.push({
			key: keyFor(question),
			kind: 'check',
			question,
			answer: stripTags(match[2] ?? ''),
			options: [],
			correct: -1,
			explain: '',
			hint,
			label,
			href,
			track,
			trackLabel,
		});
	}
	return out;
}

/**
 * Pull every quiz out of one rendered document, as a review item. A quiz counts
 * the same way a self-check does: its question comes back, and the answer is the
 * correct option with the explanation, so the review page shows why. The drill
 * reads the options, the correct index and the explanation separately.
 */
function quizzesIn(
	quizzes: readonly Quiz[],
	hint: Segment[],
	label: string,
	href: string,
	track: string,
	trackLabel: string,
): ReviewCheck[] {
	const out: ReviewCheck[] = [];
	for (const quiz of quizzes) {
		const question = stripTags(quiz.question);
		if (!question) continue;
		const correct = quiz.options[quiz.correct];
		const answer = [correct ? stripTags(correct) : '', stripTags(quiz.explain)]
			.filter(Boolean)
			.join(' ');
		out.push({
			key: keyFor(question),
			kind: 'quiz',
			question,
			answer,
			options: [...quiz.options],
			correct: quiz.correct,
			explain: quiz.explain,
			hint,
			label,
			href,
			track,
			trackLabel,
		});
	}
	return out;
}

/**
 * Walk the given modules, then every journey and design, and return the whole
 * index of self-check questions. `modules` is the reader's visible set, so the
 * caller decides what is in scope. It is async because every document's body is
 * loaded on its own, one lazy import per file; the loads run together, so the
 * whole index settles in one round trip rather than one per document.
 */
export async function buildReviewIndex(modules: readonly PlacedModule[]): Promise<ReviewCheck[]> {
	const index: ReviewCheck[] = [];
	const seen = new Set<string>();

	const add = (items: ReviewCheck[]) => {
		for (const item of items) {
			if (seen.has(item.key)) continue;
			seen.add(item.key);
			index.push(item);
		}
	};

	// Every body is a lazy import, so the walks start all their loads at once
	// rather than one after another, then read the documents back in spine order.
	// A serial await here would put a round trip between each of the ~100 files.
	const moduleDocs = await Promise.all(modules.map((m) => loadDoc(m.id)));
	for (let i = 0; i < modules.length; i++) {
		const mod = modules[i]!;
		const doc = moduleDocs[i];
		if (!doc) continue;
		const label = `Module ${mod.id} · ${mod.title}`;
		const href = `/${mod.track.slug}/${mod.slug}`;
		const hint = registerReadSegments(doc.hurry);
		add(checksIn(doc.html, hint, label, href, mod.track.slug, mod.track.title));
		add(quizzesIn(doc.quizzes, hint, label, href, mod.track.slug, mod.track.title));
	}

	const journeyDocs = await Promise.all(journeys.map((j) => loadJourney(j.slug)));
	for (let i = 0; i < journeys.length; i++) {
		const journey = journeys[i]!;
		const doc = journeyDocs[i];
		if (!doc) continue;
		const label = `Journey · ${journey.title}`;
		const href = `/journeys/${journey.slug}`;
		const hint = registerReadSegments(doc.hurry);
		add(checksIn(doc.html, hint, label, href, 'journeys', 'Journeys'));
		add(quizzesIn(doc.quizzes, hint, label, href, 'journeys', 'Journeys'));
	}

	const designDocs = await Promise.all(designs.map((d) => loadDesign(d.slug)));
	for (let i = 0; i < designs.length; i++) {
		const design = designs[i]!;
		const doc = designDocs[i];
		if (!doc) continue;
		const label = `Design · ${design.title}`;
		const href = `/design/${design.slug}`;
		const hint = registerReadSegments(doc.hurry);
		add(checksIn(doc.html, hint, label, href, 'designs', 'System designs'));
		add(quizzesIn(doc.quizzes, hint, label, href, 'designs', 'System designs'));
	}

	return index;
}
