/**
 * A small front-matter reader for the site's markdown. It handles the slice this
 * repo uses: scalar `key: value` lines, a boolean, `- item` lists, and inline
 * `[a, b, c]` lists. Kept pure so it can be tested on its own, the way the rest
 * of the site's decoding is.
 *
 * The structural metadata (id, title, summary, level, the quant lens) lives in the
 * curriculum spine. This front-matter carries only the provenance of a written
 * deep dive (whether it is built, when it was last reviewed, whether it has a
 * diagram, its references), plus the fields a glossary term page adds: its tier,
 * domain, kind, platform, and the terms it relates to.
 */

export interface DocMeta {
	status?: string;
	last_reviewed?: string;
	diagram?: boolean;
	/** `sections` marks a module on the new content model: one read of a chapter
	 *  of collapsible sections, with a hero summary. Absent means the old register
	 *  toggle. See docs/content-model.md. */
	template?: string;
	references?: string[];
	/** A term page's tier: deep (foundational) or working. */
	tier?: string;
	/** A term page's area, one value. */
	domain?: string;
	/** A term page's kind: concept, mechanism, metric, protocol, or tool. */
	kind?: string;
	/** A term page's technology or platform, when the term names one. */
	platform?: string;
	/** Other term keys this term points at. */
	related?: string[];
}

export interface ParsedDoc {
	meta: DocMeta;
	body: string;
}

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

function unquote(value: string): string {
	const v = value.trim();
	const quoted = (v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"));
	return quoted ? v.slice(1, -1) : v;
}

/** A `[a, b, c]` inline list, split on commas and unquoted. An empty list is `[]`. */
function inlineList(value: string): string[] | null {
	const v = value.trim();
	if (!v.startsWith('[') || !v.endsWith(']')) return null;
	const inner = v.slice(1, -1).trim();
	if (!inner) return [];
	return inner
		.split(',')
		.map((part) => unquote(part))
		.filter((part) => part.length > 0);
}

/** The list-valued keys, which collect `- item` lines or an inline `[...]` list. */
const LIST_KEYS = ['references', 'related'] as const;
type ListKey = (typeof LIST_KEYS)[number];

const SCALAR_KEYS = [
	'status',
	'last_reviewed',
	'tier',
	'domain',
	'kind',
	'platform',
	'template',
] as const;
type ScalarKey = (typeof SCALAR_KEYS)[number];

function isListKey(key: string): key is ListKey {
	return (LIST_KEYS as readonly string[]).includes(key);
}

function isScalarKey(key: string): key is ScalarKey {
	return (SCALAR_KEYS as readonly string[]).includes(key);
}

/** Split a markdown document into its front-matter metadata and its body. */
export function parseFrontmatter(raw: string): ParsedDoc {
	const match = FRONT_MATTER.exec(raw);
	if (!match) return { meta: {}, body: raw };

	const meta: DocMeta = {};
	let listKey: ListKey | null = null;
	for (const line of match[1]!.split(/\r?\n/)) {
		const item = /^\s*-\s+(.*)$/.exec(line);
		if (item && listKey) {
			(meta[listKey] ??= []).push(unquote(item[1]!));
			continue;
		}
		const entry = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
		if (!entry) {
			listKey = null;
			continue;
		}
		const key = entry[1]!;
		const value = entry[2]!.trim();
		if (isListKey(key)) {
			const inline = inlineList(value);
			meta[key] = inline ?? [];
			listKey = inline ? null : key;
		} else if (isScalarKey(key)) {
			meta[key] = unquote(value);
			listKey = null;
		} else if (key === 'diagram') {
			meta.diagram = value === 'true';
			listKey = null;
		} else {
			listKey = null;
		}
	}

	return { meta, body: raw.slice(match[0].length) };
}
