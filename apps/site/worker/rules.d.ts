// Wrangler loads .md as text (see the "rules" entry in wrangler.jsonc), so a
// default import of one is the file's contents as a string.
declare module '*.md' {
	const text: string;
	export default text;
}
