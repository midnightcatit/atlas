/**
 * The pure half of the site search: it turns document bodies into a compact
 * index, and runs a query against that index. It reads no files and imports
 * nothing, so the build-time indexer, the browser, and the tests all share
 * exactly this code.
 *
 * The index is one entry per term, pointing at the documents that carry it, plus
 * the section headings a result can deep-link to. That is far smaller than
 * shipping the bodies themselves: the whole site indexes to a few hundred
 * kilobytes, standing in for the megabyte of prose behind it. The bodies still
 * ship for the pages that render them; this is only the search copy.
 */

/** One document to index: its key, its markdown body, and its section headings. */
export interface IndexInput {
	key: string;
	body: string;
	headings: IndexHeading[];
}

/** A section heading: the anchor id a result links to, and the text to show. */
export interface IndexHeading {
	id: string;
	text: string;
}

/** One indexed document, as stored in the index. */
export interface IndexDoc {
	key: string;
	headings: IndexHeading[];
}

/** The index: the documents, and the postings from a term to the docs it is in. */
export interface SearchIndex {
	docs: IndexDoc[];
	/**
	 * Postings: a term maps to one packed number per document that carries it, the
	 * document id and the term's count folded into a single value (see `packPosting`).
	 * The count is what lets a document that really is about a phrase outrank one
	 * that only mentions its words, and folding it into one number keeps the index
	 * smaller than a separate pair per posting.
	 */
	terms: Record<string, number[]>;
}

/**
 * The ceiling on a term's stored count. A count is capped here so it fits in the
 * low bits of a packed posting; past a handful of mentions, more of them say
 * little about relevance.
 */
const TF_MAX = 8;

/** Fold a document id and a term count into one number: `id * TF_MAX + count`. */
function packPosting(doc: number, count: number): number {
	return doc * TF_MAX + Math.min(count, TF_MAX - 1);
}

/** One hit, before the caller resolves it to a title and a link. */
export interface RawHit {
	/** Index into `SearchIndex.docs`. */
	doc: number;
	score: number;
	/** Indices into the doc's headings that match, in order, for the snippet. */
	headings: number[];
}

/** The parts a document key names. The key is the index's stable handle for a page. */
export interface DocKey {
	kind: 'module' | 'design' | 'journey' | 'concept' | 'project';
	/** The module id, or the design, journey, concept, or project slug. */
	id: string;
	/** For a concept, the journey slug it belongs to. */
	journey?: string;
}

/** Split a word or a phrase into lowercase terms. */
export function tokenize(text: string): string[] {
	return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

/**
 * Reduce a markdown body to plain words, so the index holds prose and not the
 * syntax around it. A figure stands for a drawing and carries no words, so its
 * marker drops. An inline term falls back to the text a reader sees, whether
 * that is the term itself or the shown label. Everything else (`#`, `*`, the
 * backticks, and the rest of the punctuation) is dropped.
 */
export function stripMarkdown(body: string): string {
	return body
		.replace(/^:::\s*figure\[[a-z0-9-]+\]\s*$/gm, ' ')
		.replace(/^:::[a-z-]+(?:\[[^\]]*\])?\s*$/gm, ' ')
		.replace(/^:::\s*$/gm, ' ')
		.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, key: string, shown?: string) => shown ?? key)
		.replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, ' $1 ')
		.replace(/[^a-z0-9]+/gi, ' ');
}

/** Build the index from the documents. Pure: the same input gives the same index. */
export function buildIndex(inputs: readonly IndexInput[]): SearchIndex {
	const docs: IndexDoc[] = [];
	// A null-prototype map: a real word can be `constructor`, `toString`, or
	// another name on Object, and those must file as ordinary terms, not collide
	// with the built-in members.
	const terms = Object.create(null) as Record<string, number[]>;
	inputs.forEach((input, id) => {
		docs.push({ key: input.key, headings: input.headings });
		const counts = new Map<string, number>();
		for (const term of tokenize(stripMarkdown(input.body))) {
			counts.set(term, (counts.get(term) ?? 0) + 1);
		}
		for (const [term, count] of counts) (terms[term] ??= []).push(packPosting(id, count));
	});
	return { docs, terms };
}

/** Whether the index has this term as a key, without tripping over Object's own. */
function hasTerm(index: SearchIndex, term: string): boolean {
	return Object.prototype.hasOwnProperty.call(index.terms, term);
}

/**
 * The documents a query term reaches, each with how often the term appears. A
 * complete term matches exactly. A partial word (three letters or more) matches
 * every indexed term that starts with it, so "coher" still finds "coherence", and
 * the counts of those terms add up. A shorter partial reaches nothing, which
 * keeps a single letter from sweeping in half the vocabulary.
 */
function docsForTerm(index: SearchIndex, term: string): Map<number, number> {
	const found = new Map<number, number>();
	const addPostings = (postings: number[], replace: boolean) => {
		for (const packed of postings) {
			const doc = Math.floor(packed / TF_MAX);
			const count = packed % TF_MAX;
			found.set(doc, replace ? count : (found.get(doc) ?? 0) + count);
		}
	};
	if (hasTerm(index, term)) {
		addPostings(index.terms[term]!, true);
		return found;
	}
	if (term.length < 3) return found;
	for (const [candidate, postings] of Object.entries(index.terms)) {
		if (candidate.startsWith(term)) addPostings(postings, false);
	}
	return found;
}

/**
 * Run a query against the index. Every term must appear in a document to be a
 * full hit; when that finds nothing (a typo, or one word of several missing), the
 * search relaxes to the documents carrying any of the terms, so a near miss still
 * answers. A hit ranks by how often it carries each query term, and higher still
 * when those terms land in a heading, so a document whose section names the
 * phrase comes first and the result can deep-link to that section.
 */
export function searchDocs(index: SearchIndex, query: string): RawHit[] {
	const queries = [...new Set(tokenize(query))];
	if (queries.length === 0) return [];
	const perTerm = queries.map((term) => ({ term, docs: docsForTerm(index, term) }));
	const usable = perTerm.filter((t) => t.docs.size > 0);
	if (usable.length === 0) return [];

	let pool: Set<number> | null = null;
	if (usable.length === perTerm.length) {
		// Every term reached something, so a hit holds them all.
		pool = new Set(usable[0]!.docs.keys());
		for (const t of usable.slice(1)) {
			for (const d of pool) if (!t.docs.has(d)) pool.delete(d);
		}
	}
	// A term that reached nothing, or an intersection that came up empty, relaxes
	// to the union of whatever did reach something.
	if (!pool || pool.size === 0) {
		pool = new Set<number>();
		for (const t of usable) for (const d of t.docs.keys()) pool.add(d);
	}

	const hits: RawHit[] = [];
	for (const doc of pool) {
		const matched = perTerm.filter((t) => t.docs.has(doc));
		// The count damps through a log, so one mention still counts and a phrase
		// that recurs a dozen times counts more, but not twelve-fold more.
		let score = matched.reduce((sum, t) => sum + 1 + Math.log2(t.docs.get(doc)!), 0);
		const headings: number[] = [];
		for (const [i, heading] of (index.docs[doc]?.headings ?? []).entries()) {
			const text = heading.text.toLowerCase();
			const inHeading = matched.filter((t) => text.includes(t.term)).length;
			if (inHeading > 0) headings.push(i);
			score += inHeading * 2;
			// A heading that names every query term is a phrase match, the strongest
			// signal a section carries.
			if (matched.length >= 2 && inHeading === matched.length) score += 4;
		}
		hits.push({ doc, score, headings });
	}
	hits.sort((a, b) => b.score - a.score || a.doc - b.doc);
	return hits;
}

/**
 * Read a document key back into its parts, or null when it names nothing this
 * site builds. The keys are short handles ("m:08", "d:url-shortener",
 * "jc:saas:redis-cache") so the index stays small; the caller turns the parts
 * into a title and a link from the curriculum.
 */
export function parseKey(key: string): DocKey | null {
	const [prefix, ...rest] = key.split(':');
	const id = rest[0];
	if (prefix === 'jc') {
		const concept = rest[1];
		return rest.length === 2 && id && concept
			? { kind: 'concept', journey: id, id: concept }
			: null;
	}
	if (!id || rest.length !== 1) return null;
	if (prefix === 'm') return { kind: 'module', id };
	if (prefix === 'd') return { kind: 'design', id };
	if (prefix === 'j') return { kind: 'journey', id };
	if (prefix === 'b') return { kind: 'project', id };
	return null;
}
