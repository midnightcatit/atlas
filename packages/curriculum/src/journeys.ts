/**
 * The journeys: cross-cutting traces that stitch the spine together. Each journey
 * is one request or event followed from the electricity in the silicon up to the
 * screen, through the managed services a modern system actually runs on. The
 * spine is depth; these are breadth, and every stage links back to the module that
 * explains the mechanism.
 *
 * The stack is shared, so the three journeys are comparable rung for rung. The
 * latencies are illustrative, not a datasheet, and the prose says so.
 */

export interface StackRung {
	id: string;
	name: string;
	what: string;
	latency: string;
	/** Module ids that explain this rung. */
	modules: string[];
}

/** The canonical ladder, from the wire in the wall to the eye. */
export const stack: StackRung[] = [
	{
		id: 'power',
		name: 'Power and silicon',
		what: 'Electricity switching transistors at a clock, gates doing boolean.',
		latency: 'tens of picoseconds per gate',
		modules: ['00', '01', '02', '03'],
	},
	{
		id: 'core',
		name: 'The core',
		what: 'The instruction set, the pipeline, caches, and virtual memory.',
		latency: 'a cycle to a few hundred cycles',
		modules: ['04', '05', '06', '07', '08'],
	},
	{
		id: 'kernel',
		name: 'The kernel',
		what: 'System calls, the scheduler, and how memory is handed out.',
		latency: 'a fraction of a microsecond to a few',
		modules: ['09', '10', '11'],
	},
	{
		id: 'wire',
		name: 'The wire',
		what: 'Packets, sockets, and the network stack, in the kernel or beside it.',
		latency: 'tens of microseconds to tens of milliseconds',
		modules: ['12', '13'],
	},
	{
		id: 'edge',
		name: 'The edge',
		what: 'DNS, a CDN, a load balancer, and TLS, before the request reaches you.',
		latency: 'a millisecond to tens of milliseconds',
		modules: [],
	},
	{
		id: 'cloud',
		name: 'Managed services',
		what: 'Object storage, a cache, a queue, a database, a warehouse, rented by the second.',
		latency: 'a fraction of a millisecond to seconds',
		modules: [],
	},
	{
		id: 'app',
		name: 'The application',
		what: 'Your services and business logic, the part you actually wrote.',
		latency: 'a millisecond to hundreds',
		modules: [],
	},
	{
		id: 'ui',
		name: 'The UI and render',
		what: 'A browser or a phone, layout, and GPU compositing to a frame.',
		latency: 'about 16 milliseconds per frame',
		modules: [],
	},
	{
		id: 'eye',
		name: 'The eye',
		what: 'Photons, and a human who notices a delay above about a hundred milliseconds.',
		latency: 'perception at about 100 milliseconds',
		modules: [],
	},
];

/** What a step in a journey does, for the colour and the shape of the chart. */
export type StepKind =
	| 'net'
	| 'edge'
	| 'compute'
	| 'cache'
	| 'db'
	| 'queue'
	| 'store'
	| 'render'
	| 'gpu';

export interface Step {
	/** Who does the work: browser, CDN, app server, GPU. */
	actor: string;
	action: string;
	/** Illustrative latency in microseconds, for the chart. */
	us: number;
	kind: StepKind;
}

export interface Journey {
	id: string;
	slug: string;
	title: string;
	/** One line naming the app and its demand. */
	app: string;
	lede: string;
	/** Stack rung ids this journey spends its time in. */
	emphasizes: string[];
	steps: Step[];
	/** Module ids the journey leans on. */
	modules: string[];
}

export const journeys: Journey[] = [
	{
		id: 'journey-saas',
		slug: 'saas',
		title: 'B2B SaaS: a click in a web app',
		app: 'A marketer clicks run campaign in a browser. It has to feel instant, and it has to be correct.',
		lede: 'The request and response journey behind any web product, from the click to the rendered frame, through the edge and the managed services underneath.',
		emphasizes: ['edge', 'cloud', 'app', 'ui'],
		modules: ['09', '12', '13'],
		steps: [
			{ actor: 'Browser', action: 'Click handler runs, fetch to /api/run', us: 100, kind: 'render' },
			{ actor: 'DNS', action: 'Resolve api.example.com', us: 20000, kind: 'net' },
			{ actor: 'CDN', action: 'Static assets from the edge cache', us: 8000, kind: 'edge' },
			{ actor: 'Load balancer', action: 'TLS handshake, route to an app server', us: 4000, kind: 'net' },
			{ actor: 'App server', action: 'Authenticate, validate, run the handler', us: 3000, kind: 'compute' },
			{ actor: 'Redis', action: 'Session and cache lookup', us: 400, kind: 'cache' },
			{ actor: 'Postgres', action: 'Read and write the campaign row', us: 4000, kind: 'db' },
			{ actor: 'Queue', action: 'Enqueue the async fan-out job', us: 800, kind: 'queue' },
			{ actor: 'Browser', action: 'Render the response to a frame', us: 16000, kind: 'render' },
		],
	},
	{
		id: 'journey-quant',
		slug: 'quant',
		title: 'Quant: a tick, end to end',
		app: 'A market data tick arrives and an order goes out. The whole budget is single-digit microseconds.',
		lede: 'The low-latency path a trading system is built around, plus the slower research path that decides what the hot path should do.',
		emphasizes: ['power', 'core', 'kernel', 'wire'],
		modules: ['04', '05', '06', '12', '13'],
		steps: [
			{ actor: 'NIC', action: 'Packet lands, DMA into a ring', us: 1, kind: 'net' },
			{ actor: 'User space', action: 'Poll-mode driver reads the ring, no kernel', us: 0.2, kind: 'net' },
			{ actor: 'Feed handler', action: 'Decode the message, update the book', us: 0.3, kind: 'compute' },
			{ actor: 'Strategy', action: 'Signal, then the risk check', us: 0.5, kind: 'compute' },
			{ actor: 'Gateway', action: 'Encode the order', us: 0.2, kind: 'compute' },
			{ actor: 'NIC', action: 'Send toward the exchange', us: 1, kind: 'net' },
			{ actor: 'Exchange', action: 'Half round trip to the matching engine', us: 30, kind: 'net' },
		],
	},
	{
		id: 'journey-inference',
		slug: 'inference',
		title: 'AI: a prompt to a token',
		app: 'A user sends a prompt and the model streams the answer back, token by token.',
		lede: 'The inference path behind an LLM product: gateway, retrieval, and a GPU-bound prefill and decode, where the accelerator sets the pace.',
		emphasizes: ['cloud', 'app'],
		modules: ['19'],
		steps: [
			{ actor: 'API gateway', action: 'Authenticate, rate limit, admit the request', us: 2000, kind: 'compute' },
			{ actor: 'Router', action: 'Pick an inference cluster with capacity', us: 1000, kind: 'compute' },
			{ actor: 'Vector store', action: 'Retrieve context for the prompt', us: 10000, kind: 'store' },
			{ actor: 'Scheduler', action: 'Batch and queue onto a GPU', us: 5000, kind: 'queue' },
			{ actor: 'GPU', action: 'Prefill the prompt, compute bound', us: 150000, kind: 'gpu' },
			{ actor: 'GPU', action: 'Decode one token', us: 30000, kind: 'gpu' },
			{ actor: 'Stream', action: 'Send the token to the client', us: 5000, kind: 'net' },
		],
	},
];

/** A human-readable duration for a microsecond value; illustrative, not exact. */
export function formatDuration(us: number): string {
	if (us < 1) return `${Math.round(us * 1000)} ns`;
	if (us < 1000) return `${us} µs`;
	const ms = us / 1000;
	return `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`;
}

export function findJourney(slug: string): Journey | undefined {
	return journeys.find((j) => j.slug === slug);
}
