/**
 * The projects: guided, end-to-end builds that tie the spine together and produce
 * something real. Where a journey follows a request through a system that already
 * exists, a project has you build the system, one module at a time, and end with a
 * running thing you understand from the wire up.
 */
export interface Project {
	id: string;
	slug: string;
	title: string;
	/** One line naming what you will have built. */
	lede: string;
	/** Module ids the project draws on. */
	modules: string[];
}

export const projects: Project[] = [
	{
		id: 'url-shortener',
		slug: 'url-shortener',
		title: 'Build a URL shortener',
		lede: 'A web service with a database, a cache, and a rate limit, from an empty repo to a running API.',
		modules: ['37', '40', '38'],
	},
	{
		id: 'kv-store',
		slug: 'key-value-store',
		title: 'Build a key-value store',
		lede: 'A persistent store with a write-ahead log and an in-memory index, the engine under a database.',
		modules: ['08', '37'],
	},
	{
		id: 'tiny-compiler',
		slug: 'tiny-compiler',
		title: 'Build a tiny compiler',
		lede: 'Source to bytecode to a stack machine, the whole pipeline, small enough to hold in your head.',
		modules: ['14', '32'],
	},
	{
		id: 'matching-engine',
		slug: 'matching-engine',
		title: 'Build a matching engine',
		lede: 'A limit order book with price-time priority and a trade tape, the core of an exchange.',
		modules: ['23', '24'],
	},
	{
		id: 'inference-service',
		slug: 'inference-service',
		title: 'Build an inference service',
		lede: 'A gateway and a batching scheduler around a model, and the metrics that show where the time goes.',
		modules: ['19', '41'],
	},
];

export function findProject(slug: string): Project | undefined {
	return projects.find((p) => p.slug === slug);
}
