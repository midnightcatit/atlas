/**
 * The journeys: cross-cutting traces that stitch the spine together. Each journey
 * is one request or event followed from the electricity in the silicon up to the
 * screen, through the managed services a modern system actually runs on. The
 * spine is depth; these are breadth, and every stage links back to the module that
 * explains the mechanism.
 *
 * A journey has three views: a stack (the rung ladder), a graph (the node-link
 * diagram, boundaries and branches), and a sequence with its latency chart. The
 * stack is shared, so the journeys are comparable rung for rung. The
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
		modules: ['06', '07', '08', '09'],
	},
	{
		id: 'core',
		name: 'The core',
		what: 'The instruction set, the pipeline, caches, and virtual memory.',
		latency: 'a cycle to a few hundred cycles',
		modules: ['10', '11', '12', '13', '14'],
	},
	{
		id: 'kernel',
		name: 'The kernel',
		what: 'System calls, the scheduler, and how memory is handed out.',
		latency: 'a fraction of a microsecond to a few',
		modules: ['15', '16', '17'],
	},
	{
		id: 'wire',
		name: 'The wire',
		what: 'Packets, sockets, and the network stack, in the kernel or beside it.',
		latency: 'tens of microseconds to tens of milliseconds',
		modules: ['18', '19'],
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

/** A boundary in the graph: client, edge, your network, the data tier. */
export interface GraphGroup {
	id: string;
	label: string;
}

/** A service or actor drawn as a node. */
export interface GraphNode {
	id: string;
	label: string;
	group: string;
	kind: StepKind;
	/** The module that explains this station, when the node is a station. */
	module?: string;
}

/** A call or flow, drawn as an edge, labelled with the protocol or the payload. */
export interface GraphEdge {
	from: string;
	to: string;
	label?: string;
}

export interface JourneyGraph {
	groups: GraphGroup[];
	nodes: GraphNode[];
	edges: GraphEdge[];
}

/** A drill-down: one component of a journey, given its own page. */
export interface JourneyConcept {
	slug: string;
	title: string;
	lede: string;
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
	graph: JourneyGraph;
	steps: Step[];
	/** Modules the journey leans on. */
	modules: string[];
	/** Drill-down pages, one component each. */
	concepts: JourneyConcept[];
}

export const journeys: Journey[] = [
	{
		id: 'journey-saas',
		slug: 'saas',
		title: 'B2B SaaS: a click in a web app',
		app: 'A marketer clicks run campaign in a browser. It has to feel instant, and it has to be correct.',
		lede: 'The request and response journey behind any web product, from the click to the rendered frame, through the edge and the managed services underneath.',
		emphasizes: ['edge', 'cloud', 'app', 'ui'],
		graph: {
			groups: [
				{ id: 'client', label: 'Client' },
				{ id: 'edge', label: 'Edge' },
				{ id: 'app', label: 'Your network' },
				{ id: 'data', label: 'Data' },
				{ id: 'async', label: 'Async' },
			],
			nodes: [
				{ id: 'browser', label: 'Browser', group: 'client', kind: 'render' },
				{ id: 'dns', label: 'DNS', group: 'edge', kind: 'net' },
				{ id: 'cdn', label: 'CDN', group: 'edge', kind: 'edge' },
				{ id: 'lb', label: 'Load balancer', group: 'edge', kind: 'net' },
				{ id: 'api', label: 'App server', group: 'app', kind: 'compute' },
				{ id: 'redis', label: 'Redis cache', group: 'data', kind: 'cache' },
				{ id: 'pg', label: 'Postgres', group: 'data', kind: 'db' },
				{ id: 'queue', label: 'Queue', group: 'async', kind: 'queue' },
				{ id: 'worker', label: 'Worker', group: 'async', kind: 'compute' },
				{ id: 's3', label: 'Object store', group: 'async', kind: 'store' },
			],
			edges: [
				{ from: 'browser', to: 'dns', label: 'resolve' },
				{ from: 'browser', to: 'cdn', label: 'assets' },
				{ from: 'browser', to: 'lb', label: 'api call' },
				{ from: 'lb', to: 'api', label: 'route' },
				{ from: 'api', to: 'redis', label: 'session' },
				{ from: 'api', to: 'pg', label: 'read / write' },
				{ from: 'api', to: 'queue', label: 'enqueue' },
				{ from: 'queue', to: 'worker', label: 'job' },
				{ from: 'worker', to: 's3', label: 'write' },
				{ from: 'api', to: 'browser', label: 'response' },
			],
		},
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
		modules: ['15', '18', '19'],
		concepts: [
			{
				slug: 'load-balancer',
				title: 'The load balancer',
				lede: 'The front door: how a request picks a server, and what happens when one goes away.',
			},
			{
				slug: 'app-server',
				title: 'The app server',
				lede: 'The stateless process that runs your code, and why stateless is the whole trick.',
			},
			{
				slug: 'redis-cache',
				title: 'The Redis cache',
				lede: 'A hash table in memory, and the cache-aside pattern that keeps the database off the hot path.',
			},
			{
				slug: 'database',
				title: 'The database',
				lede: 'The row store of record, its indexes, and the read-write split.',
			},
			{
				slug: 'queue',
				title: 'The queue and workers',
				lede: 'Turning a slow job into a fast response, and the delivery guarantees that decide your failure modes.',
			},
			{
				slug: 'auth-service',
				title: 'The auth service',
				lede: 'Who you are, and how every service knows it on every request without asking the database.',
			},
			{
				slug: 'search',
				title: 'Search',
				lede: 'Turning a query into ranked results over a tenant, an inverted index, and where ranking happens.',
			},
			{
				slug: 'observability',
				title: 'Observability',
				lede: 'Logs, metrics, and traces, and how you find out what broke before a customer tells you.',
			},
		],
	},
	{
		id: 'journey-quant',
		slug: 'quant',
		title: 'Quant: a tick, end to end',
		app: 'A market data tick arrives and an order goes out. The whole budget is single-digit microseconds.',
		lede: 'The low-latency path a trading system is built around, plus the slower research path that decides what the hot path should do.',
		emphasizes: ['power', 'core', 'kernel', 'wire'],
		graph: {
			groups: [
				{ id: 'exchange', label: 'Exchange' },
				{ id: 'nic', label: 'NIC' },
				{ id: 'hot', label: 'User space (hot path)' },
				{ id: 'research', label: 'Research' },
			],
			nodes: [
				{ id: 'ex', label: 'Matching engine', group: 'exchange', kind: 'net' },
				{ id: 'nicin', label: 'NIC (receive)', group: 'nic', kind: 'net' },
				{ id: 'nicout', label: 'NIC (send)', group: 'nic', kind: 'net' },
				{ id: 'feed', label: 'Feed handler', group: 'hot', kind: 'compute' },
				{ id: 'book', label: 'Order book', group: 'hot', kind: 'cache' },
				{ id: 'strategy', label: 'Strategy', group: 'hot', kind: 'compute' },
				{ id: 'risk', label: 'Risk check', group: 'hot', kind: 'compute' },
				{ id: 'gateway', label: 'Order gateway', group: 'hot', kind: 'compute' },
				{ id: 'lake', label: 'Object store', group: 'research', kind: 'store' },
				{ id: 'warehouse', label: 'Warehouse', group: 'research', kind: 'db' },
				{ id: 'backtest', label: 'Backtest', group: 'research', kind: 'compute' },
			],
			edges: [
				{ from: 'ex', to: 'nicin', label: 'tick' },
				{ from: 'nicin', to: 'feed', label: 'DMA ring' },
				{ from: 'feed', to: 'book', label: 'update' },
				{ from: 'book', to: 'strategy', label: 'signal' },
				{ from: 'strategy', to: 'risk', label: 'check' },
				{ from: 'risk', to: 'gateway', label: 'order' },
				{ from: 'gateway', to: 'nicout', label: 'encode' },
				{ from: 'nicout', to: 'ex', label: 'send' },
				{ from: 'lake', to: 'warehouse', label: 'scan history' },
				{ from: 'warehouse', to: 'backtest', label: 'features' },
				{ from: 'backtest', to: 'strategy', label: 'deploy' },
			],
		},
		steps: [
			{ actor: 'NIC', action: 'Packet lands, DMA into a ring', us: 1, kind: 'net' },
			{ actor: 'User space', action: 'Poll-mode driver reads the ring, no kernel', us: 0.2, kind: 'net' },
			{ actor: 'Feed handler', action: 'Decode the message, update the book', us: 0.3, kind: 'compute' },
			{ actor: 'Strategy', action: 'Signal, then the risk check', us: 0.5, kind: 'compute' },
			{ actor: 'Gateway', action: 'Encode the order', us: 0.2, kind: 'compute' },
			{ actor: 'NIC', action: 'Send toward the exchange', us: 1, kind: 'net' },
			{ actor: 'Exchange', action: 'Half round trip to the matching engine', us: 30, kind: 'net' },
		],
		modules: ['10', '11', '12', '18', '19'],
		concepts: [
			{
				slug: 'matching-engine',
				title: 'The matching engine',
				lede: 'The component that turns orders into trades, and the data structures that make it fast.',
			},
			{
				slug: 'feed-handler',
				title: 'The feed handler',
				lede: 'Decoding a market data stream into an order book, one message at a time.',
			},
			{
				slug: 'order-gateway',
				title: 'The order gateway',
				lede: 'The last hop before the exchange, and the risk checks that must not slow it down.',
			},
			{
				slug: 'colocation',
				title: 'Colocation',
				lede: 'The physical edge: cabinets, cross-connects, and the speed of light as an engineering constraint.',
			},
			{
				slug: 'data-pipeline',
				title: 'The data pipeline',
				lede: 'Tick data to features to a backtest, the research path at scale, and why it is a different job from the hot path.',
			},
		],
	},
	{
		id: 'journey-inference',
		slug: 'inference',
		title: 'AI: a prompt to a token',
		app: 'A user sends a prompt and the model streams the answer back, token by token.',
		lede: 'The inference path behind an LLM product: gateway, retrieval, and a GPU-bound prefill and decode, where the accelerator sets the pace.',
		emphasizes: ['cloud', 'app'],
		graph: {
			groups: [
				{ id: 'client', label: 'Client' },
				{ id: 'gw', label: 'Gateway' },
				{ id: 'svc', label: 'Services' },
				{ id: 'data', label: 'Retrieval' },
				{ id: 'gpu', label: 'Accelerator' },
			],
			nodes: [
				{ id: 'browser', label: 'Client app', group: 'client', kind: 'render' },
				{ id: 'apigw', label: 'API gateway', group: 'gw', kind: 'compute' },
				{ id: 'router', label: 'Router', group: 'svc', kind: 'compute' },
				{ id: 'scheduler', label: 'Batch scheduler', group: 'svc', kind: 'queue' },
				{ id: 'vs', label: 'Vector store', group: 'data', kind: 'store' },
				{ id: 'gpu', label: 'GPU (prefill, decode)', group: 'gpu', kind: 'gpu' },
				{ id: 'stream', label: 'Token stream', group: 'svc', kind: 'net' },
			],
			edges: [
				{ from: 'browser', to: 'apigw', label: 'prompt' },
				{ from: 'apigw', to: 'router', label: 'auth, route' },
				{ from: 'router', to: 'vs', label: 'retrieve' },
				{ from: 'vs', to: 'scheduler', label: 'context' },
				{ from: 'router', to: 'scheduler', label: 'batch' },
				{ from: 'scheduler', to: 'gpu', label: 'prefill, decode' },
				{ from: 'gpu', to: 'stream', label: 'tokens' },
				{ from: 'stream', to: 'browser', label: 'SSE stream' },
			],
		},
		steps: [
			{ actor: 'API gateway', action: 'Authenticate, rate limit, admit the request', us: 2000, kind: 'compute' },
			{ actor: 'Router', action: 'Pick an inference cluster with capacity', us: 1000, kind: 'compute' },
			{ actor: 'Vector store', action: 'Retrieve context for the prompt', us: 10000, kind: 'store' },
			{ actor: 'Scheduler', action: 'Batch and queue onto a GPU', us: 5000, kind: 'queue' },
			{ actor: 'GPU', action: 'Prefill the prompt, compute bound', us: 150000, kind: 'gpu' },
			{ actor: 'GPU', action: 'Decode one token', us: 30000, kind: 'gpu' },
			{ actor: 'Stream', action: 'Send the token to the client', us: 5000, kind: 'net' },
		],
		modules: ['25'],
		concepts: [
			{
				slug: 'api-gateway',
				title: 'The API gateway',
				lede: 'Authentication, rate limiting, and routing for a model API, on the hot path of every request.',
			},
			{
				slug: 'vector-store',
				title: 'The vector store',
				lede: 'Nearest-neighbour search over embeddings, and why it is a systems problem before it is a maths one.',
			},
			{
				slug: 'gpu-serving',
				title: 'GPU serving and batching',
				lede: 'Keeping an expensive chip busy with continuous batching, and the latency it trades away.',
			},
			{
				slug: 'prompt-cache',
				title: 'The prompt cache',
				lede: 'Reusing the expensive prefill when prompts share a prefix, and how a cache key is built for tokens.',
			},
			{
				slug: 'evaluation',
				title: 'Evaluation',
				lede: 'How you know a model change is an improvement, from offline sets to online experiments.',
			},
		],
	},
	{
		id: 'journey-click',
		slug: 'click',
		title: 'Follow the click',
		app: 'A buyer clicks Buy once. The same click is followed down through every layer, from the browser event to the transistor that switches.',
		lede: 'One object explained every way: the click at the browser, on the wire, in a process, through a service and its cache, into a row on a page, then down to the instructions and the gates underneath.',
		emphasizes: ['power', 'core', 'kernel', 'wire', 'edge', 'cloud', 'app', 'ui', 'eye'],
		graph: {
			groups: [
				{ id: 'client', label: 'The browser' },
				{ id: 'network', label: 'The network' },
				{ id: 'server', label: 'The server' },
				{ id: 'service', label: 'The service' },
				{ id: 'data', label: 'The data tier' },
				{ id: 'machine', label: 'The machine' },
				{ id: 'hardware', label: 'The hardware' },
			],
			nodes: [
				{ id: 'event', label: 'The click event', group: 'client', kind: 'render', module: '01' },
				{ id: 'request', label: 'The request', group: 'network', kind: 'net', module: '18' },
				{ id: 'server', label: 'The server process', group: 'server', kind: 'compute', module: '15' },
				{ id: 'service', label: 'The service', group: 'service', kind: 'compute', module: '50' },
				{ id: 'cache', label: 'The cache', group: 'data', kind: 'cache', module: '56' },
				{ id: 'database', label: 'The database', group: 'data', kind: 'db', module: '47' },
				{ id: 'machine', label: 'The runtime and machine', group: 'machine', kind: 'compute', module: '11' },
				{ id: 'hardware', label: 'The hardware', group: 'hardware', kind: 'edge', module: '06' },
			],
			edges: [
				{ from: 'event', to: 'request', label: 'fetch' },
				{ from: 'request', to: 'server', label: 'TCP, TLS' },
				{ from: 'server', to: 'service', label: 'syscall, auth' },
				{ from: 'service', to: 'cache', label: 'read' },
				{ from: 'cache', to: 'database', label: 'miss' },
				{ from: 'database', to: 'machine', label: 'query runs' },
				{ from: 'machine', to: 'hardware', label: 'gates switch' },
			],
		},
		steps: [
			{ actor: 'Browser', action: 'The click handler turns the event into a fetch', us: 100, kind: 'render' },
			{ actor: 'DNS', action: 'Resolve the API name', us: 20000, kind: 'net' },
			{ actor: 'Network', action: 'TCP and TLS round trips before the request', us: 4000, kind: 'net' },
			{ actor: 'Server', action: 'Wake the process and accept the socket', us: 3000, kind: 'compute' },
			{ actor: 'Service', action: 'Authenticate the buyer and apply the buy rule', us: 3000, kind: 'compute' },
			{ actor: 'Cache', action: 'Look up the buyer and the item', us: 400, kind: 'cache' },
			{ actor: 'Database', action: 'Read the row and write the order', us: 4000, kind: 'db' },
			{ actor: 'CPU', action: 'Run the query code and miss a cache line', us: 100, kind: 'compute' },
			{ actor: 'Gates', action: 'Switch at the clock, once per decision', us: 0.3, kind: 'compute' },
		],
		modules: ['01', '18', '15', '50', '56', '47', '11', '06'],
		concepts: [
			{
				slug: 'browser-event',
				title: 'The click event',
				lede: 'How one push becomes a handler, and the handler becomes a request.',
			},
			{
				slug: 'network-request',
				title: 'DNS, TCP, and TLS',
				lede: 'The three round trips before the click reaches the server.',
			},
			{
				slug: 'server-process',
				title: 'The process behind the socket',
				lede: 'The socket, the syscall, and the scheduler that decide when the click runs.',
			},
			{
				slug: 'database-page',
				title: 'A row, a page, an index',
				lede: 'How the click finds one row among a billion, and why the disk sets the floor.',
			},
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
