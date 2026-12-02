/**
 * The system designs: classic "design a system" problems, each worked through the
 * way a senior engineer would on a whiteboard, requirements first, then the API,
 * the data model, the scaling, and the failure modes, with the parts linked back
 * to the modules and the journeys. Where a journey follows a system that exists
 * and a project has you build one, a design has you reason about the shape of one
 * before any code.
 */
export interface Design {
	id: string;
	slug: string;
	title: string;
	/** One line naming the problem. */
	lede: string;
	/** Module ids the design draws on. */
	modules: string[];
}

export const designs: Design[] = [
	{
		id: 'rate-limiter',
		slug: 'rate-limiter',
		title: 'Design a rate limiter',
		lede: 'Hold a caller to a budget across many servers, where the counter is shared and the clock is not.',
		modules: ['38', '40'],
	},
	{
		id: 'news-feed',
		slug: 'news-feed',
		title: 'Design a news feed',
		lede: 'Fan a post out to millions of followers, most of whom are not online, without reading everything on read.',
		modules: ['37', '38'],
	},
	{
		id: 'chat',
		slug: 'chat',
		title: 'Design a chat service',
		lede: 'Deliver messages in order, once, to clients that go offline and come back, over connections that drop.',
		modules: ['38', '40'],
	},
	{
		id: 'metrics-pipeline',
		slug: 'metrics-pipeline',
		title: 'Design a metrics pipeline',
		lede: 'Take millions of events a second, keep the recent ones hot, and answer percentiles over the rest.',
		modules: ['38', '41'],
	},
	{
		id: 'payment-system',
		slug: 'payment-system',
		title: 'Design a payment system',
		lede: 'Move money exactly once between two ledgers, where a duplicate is a loss and a retry is normal.',
		modules: ['38', '39'],
	},
	{
		id: 'search',
		slug: 'search',
		title: 'Design a search service',
		lede: 'Turn documents into an index, keep it fresh as they change, and rank results in milliseconds.',
		modules: ['32', '38'],
	},
];

export function findDesign(slug: string): Design | undefined {
	return designs.find((d) => d.slug === slug);
}
