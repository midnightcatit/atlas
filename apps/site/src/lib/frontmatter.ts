/**
 * A small front-matter reader for module content. It handles the slice this repo
 * uses: scalar `key: value` lines, a boolean, and `- item` lists. Kept pure so it
 * can be tested on its own, the way the rest of the site's decoding is.
 *
 * The structural metadata (id, title, summary, level, the quant lens) lives in the
 * curriculum spine. This front-matter carries only the provenance of a written
 * deep dive: whether it is built, when it was last reviewed, whether it has a
 * diagram, and its references.
 */

export interface DocMeta {
	status?: string;
	last_reviewed?: string;
	diagram?: boolean;
	references?: string[];
}

export interface ParsedDoc {
	meta: DocMeta;
	body: string;
}

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

function unquote(value: string): string {
	const v = value.trim();
	const quoted =
		(v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"));
	return quoted ? v.slice(1, -1) : v;
}

/** Split a markdown document into its front-matter metadata and its body. */
export function parseFrontmatter(raw: string): ParsedDoc {
	const match = FRONT_MATTER.exec(raw);
	if (!match) return { meta: {}, body: raw };

	const meta: DocMeta = {};
	let inReferences = false;
	for (const line of match[1]!.split(/\r?\n/)) {
		const item = /^\s*-\s+(.*)$/.exec(line);
		if (item && inReferences) {
			(meta.references ??= []).push(unquote(item[1]!));
			continue;
		}
		const entry = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
		if (!entry) continue;
		const key = entry[1]!;
		const value = entry[2]!.trim();
		inReferences = key === 'references';
		if (key === 'references') meta.references = [];
		else if (key === 'status') meta.status = unquote(value);
		else if (key === 'last_reviewed') meta.last_reviewed = unquote(value);
		else if (key === 'diagram') meta.diagram = value === 'true';
	}

	return { meta, body: raw.slice(match[0].length) };
}
