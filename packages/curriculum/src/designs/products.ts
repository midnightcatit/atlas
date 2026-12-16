/**
 * Product designs: a whole system, from the requirements to the failure that
 * bites in production. One entry per product in taxonomy section 1.
 *
 * A node whose `design` is set drills into that component's page; the slug must
 * match a component in `components.ts` (the sibling batch). The shared slug list
 * is in the board note for the products batch.
 */
import type { Design } from './types';

export const urlShortener: Design = {
	id: 'url-shortener',
	slug: 'url-shortener',
	title: 'Design a URL shortener',
	lede: 'Map a long URL to a short code and redirect fast at extreme read volume.',
	modules: ['37', '38', '40'],
	kind: 'product',
	domain: 'Infrastructure and platform',
	difficulty: 'entry',
	components: ['redis', 'key-value-store-component', 'id-service', 'cdn'],
	patterns: ['caching-strategies', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Browser', role: 'client', partition: 0, note: 'Follows the short link' },
			{ id: 'edge', label: 'Edge cache', role: 'cache', partition: 1, note: 'Serves the hot redirect', design: 'cdn' },
			{
				id: 'write',
				label: 'Write service',
				role: 'service',
				partition: 2,
				responsibilities: ['Mint a code', 'Store the mapping'],
			},
			{ id: 'counter', label: 'Code minter', role: 'service', partition: 3, note: 'Sequence or random code', design: 'id-service' },
			{ id: 'store', label: 'Link store', role: 'store', partition: 4, note: 'code to long_url', design: 'key-value-store-component' },
			{ id: 'model', label: 'code -> { long_url, owner, expires_at }', role: 'store', annotation: true, beside: 'store' },
		],
		edges: [
			{ from: 'client', to: 'edge', label: 'GET /{code}', kind: 'request' },
			{ from: 'edge', to: 'client', label: '302 Location', kind: 'response' },
			{ from: 'edge', to: 'store', label: 'lookup on miss', kind: 'read' },
			{ from: 'write', to: 'counter', label: 'mint code', kind: 'request' },
			{ from: 'write', to: 'store', label: 'PUT {code}', kind: 'write' },
			{ from: 'client', to: 'write', label: 'POST /urls', kind: 'request' },
			{ from: 'write', to: 'client', label: '201 { short_url }', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Map a long url to a short code and redirect by looking the code up, with the redirect served from a cache.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Mint codes from a sequence or at random with a collision check, keep the mapping in a key-value store, and cache the hot codes at the edge.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Scramble sequential codes so links cannot be enumerated, replicate the mapping so a region loss survives, and enforce expiry on read so a dead link is one lookup.',
		},
	],
	anchors: {
		whereItRuns:
			'Bitly and TinyURL, Cloudflare or a CDN at the edge, Redis or a key-value store for the mapping, and a sequence or random token for the code.',
		explainInFive: [
			'A url shortener maps a long address to a short code and redirects the reader.',
			'Almost all traffic is the redirect, so it is served from a cache at the edge, not from a central store.',
			'The write path mints a code and stores the mapping; it can be slow and central.',
			'Codes must be unique and hard to guess, so a sequence is scrambled or a random token is checked for collisions.',
			'The hard part is the read volume and the hot link, not the write.',
		],
		productionFailure:
			'A redirect that reaches a central store on every click cannot hold the traffic, so one popular link becomes a bottleneck for the whole service.',
	},
};

export const keyValueStore: Design = {
	id: 'key-value-store',
	slug: 'key-value-store',
	title: 'Design a key-value store',
	lede: 'Build a distributed map with tunable consistency, from a single node to a replicated cluster.',
	modules: ['37', '38'],
	kind: 'product',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: ['key-value-store-component', 'distributed-log', 'coordination-service'],
	patterns: ['consistent-hashing', 'quorums', 'replication'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'get / put by key' },
			{ id: 'router', label: 'Request router', role: 'service', partition: 1, responsibilities: ['Hash the key', 'Choose the replica set'] },
			{ id: 'nodeA', label: 'Node A', role: 'store', partition: 2, note: 'Owns a key range', design: 'key-value-store-component' },
			{ id: 'nodeB', label: 'Node B', role: 'store', partition: 3, note: 'Replica', design: 'key-value-store-component' },
			{ id: 'nodeC', label: 'Node C', role: 'store', partition: 4, note: 'Replica', design: 'key-value-store-component' },
			{ id: 'ring', label: 'membership ring', role: 'store', annotation: true, beside: 'router', note: 'who owns which range' },
		],
		edges: [
			{ from: 'client', to: 'router', label: 'get(k) / put(k,v)', kind: 'request' },
			{ from: 'router', to: 'nodeA', label: 'write k, v', kind: 'write' },
			{ from: 'router', to: 'nodeB', label: 'write k, v', kind: 'write' },
			{ from: 'router', to: 'nodeC', label: 'write k, v', kind: 'write' },
			{ from: 'nodeB', to: 'router', label: 'ack', kind: 'response' },
			{ from: 'router', to: 'client', label: 'ok when W acks', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Hash a key to a node and store the value there, with a replica on a neighbour so a node loss does not lose the key.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Place keys on a ring with consistent hashing, and let the caller pick read and write quorums so R + W > N gives a fresh read.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Reconcile divergent replicas with a version rule, repair with anti-entropy, and detect a hot key so one node does not take the fleet load.',
		},
	],
	anchors: {
		whereItRuns:
			'Amazon DynamoDB and Dynamo, Apache Cassandra, Riak, etcd, and Cloudflare KV. The ring and the quorum are the shape Dynamo described.',
		explainInFive: [
			'A key-value store is a distributed map from a key to an opaque value.',
			'Keys are spread across nodes by consistent hashing, so adding a node moves only a slice.',
			'Each key is replicated to a few nodes, and the caller picks how many must agree for a read or a write.',
			'When R + W > N, a read meets at least one replica that saw the latest acknowledged write, and a version rule picks it; lowering W trades freshness for write availability.',
			'Conflicts from concurrent writes are resolved by a version rule, and replicas are repaired in the background.',
		],
		productionFailure:
			'A hot key hashes to one node and takes the traffic of the whole fleet, so one shard saturates and the cluster slows for everyone who touches that key.',
	},
};

export const uniqueIdGenerator: Design = {
	id: 'unique-id-generator',
	slug: 'unique-id-generator',
	title: 'Design a unique id generator',
	lede: 'Mint ids that no other node will mint, without a central round trip, that still sort by time.',
	modules: ['32', '37', '38'],
	kind: 'product',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: ['id-service', 'coordination-service'],
	patterns: ['partitioning'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Requests an id' },
			{
				id: 'node',
				label: 'Generator node',
				role: 'service',
				partition: 1,
				responsibilities: ['Read the clock', 'Pack timestamp, node, sequence'],
			},
			{ id: 'coord', label: 'Coordination service', role: 'service', partition: 2, note: 'Leases node ids', design: 'coordination-service' },
			{ id: 'clock', label: 'Node clock', role: 'external', partition: 2, note: 'NTP-synced' },
			{ id: 'model', label: 'id = (ts << 22) | (node << 12) | seq', role: 'store', annotation: true, beside: 'node' },
		],
		edges: [
			{ from: 'app', to: 'node', label: 'next_id()', kind: 'request' },
			{ from: 'node', to: 'coord', label: 'lease node id', kind: 'request' },
			{ from: 'node', to: 'clock', label: 'read time', kind: 'read' },
			{ from: 'node', to: 'app', label: '64-bit id', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Generate ids that are unique across nodes with no central round trip, so an id is cheap; only a clock rollback pauses minting.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Pack a timestamp, a machine id, and a per-machine sequence into one number, so ids sort by time and stay unique.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Handle clock rollback, cap the sequence per millisecond, and assign machine ids from a small coordination service so two nodes never share one.',
		},
	],
	anchors: {
		whereItRuns:
			'Twitter Snowflake, Sonyflake, ULID, and UUIDv7. Redis INCR and a database sequence are the central alternatives. etcd or ZooKeeper hands out machine ids.',
		explainInFive: [
			'An id generator mints ids that are unique across machines without asking a central server each time.',
			'A common shape packs a timestamp, a machine id, and a per-machine sequence into one number.',
			'Because the timestamp leads, the ids sort roughly by time, which helps keys and indexes.',
			'Machine ids come from a small coordination service so two nodes never pick the same one.',
			'The hard part is the clock and the per-millisecond sequence limit, not the bit packing.',
		],
		productionFailure:
			'A clock steps backward and a node reissues ids it already used, so a key collides and a write silently overwrites another.',
	},
};

export const distributedCache: Design = {
	id: 'distributed-cache',
	slug: 'distributed-cache',
	title: 'Design a distributed cache',
	lede: 'Serve hot reads from a sharded, replicated in-memory layer with eviction and invalidation.',
	modules: ['37', '38', '46'],
	kind: 'product',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: ['distributed-cache-component', 'redis', 'relational-database'],
	patterns: ['consistent-hashing', 'cache-invalidation', 'cache-stampede', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Reads before the database' },
			{ id: 'router', label: 'Cache router', role: 'service', partition: 1, responsibilities: ['Hash the key to a shard', 'Retry the replica on failure'] },
			{ id: 'shard1', label: 'Shard 1', role: 'cache', partition: 2, note: 'Keys in range 1', design: 'distributed-cache-component' },
			{ id: 'shard2', label: 'Shard 2', role: 'cache', partition: 3, note: 'Keys in range 2', design: 'distributed-cache-component' },
			{ id: 'db', label: 'Database', role: 'store', partition: 4, note: 'Source of truth', design: 'relational-database' },
		],
		edges: [
			{ from: 'app', to: 'router', label: 'GET key', kind: 'read' },
			{ from: 'router', to: 'shard1', label: 'lookup key', kind: 'read' },
			{ from: 'shard1', to: 'router', label: 'value or miss', kind: 'response' },
			{ from: 'router', to: 'app', label: 'value', kind: 'response' },
			{ from: 'router', to: 'db', label: 'read on miss', kind: 'read' },
			{ from: 'app', to: 'router', label: 'SET key ttl', kind: 'write' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Check the cache before the database, return a hit, and on a miss read the database and store the value with a time to live.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Hash keys to shards so the cache scales past one machine, and replicate each shard so a node loss does not empty the cache.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Stop a stampede when a hot key expires, split or replicate a hot key, and on a write delete the key rather than update it, giving a refill a version so a reader that loaded the old value cannot restore it.',
		},
	],
	anchors: {
		whereItRuns:
			'Redis Cluster and Memcached fleets, Amazon ElastiCache and GCP Memorystore, and an in-process cache in front of them for the hottest keys.',
		explainInFive: [
			'A distributed cache keeps hot values in memory across many machines so the database is read less.',
			'Keys are hashed to shards, so capacity and throughput scale by adding nodes.',
			'Each shard is replicated, so a node loss fails over instead of emptying the cache.',
			'A miss reads the database and fills the cache with a time to live.',
			'The hard problems are invalidation, the stampede when a hot key expires, and a single hot key on one shard.',
		],
		productionFailure:
			'A hot key expires and thousands of callers rebuild it at once, so the stampede reaches the database and takes it down through the cache.',
	},
};

export const rateLimiter: Design = {
	id: 'rate-limiter',
	slug: 'rate-limiter',
	title: 'Design a rate limiter',
	lede: 'Hold a caller to a budget across many servers, where the counter is shared and the clock is not.',
	modules: ['38', '40'],
	kind: 'product',
	domain: 'Infrastructure and platform',
	difficulty: 'entry',
	components: ['redis'],
	patterns: ['rate-limiting', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'client', label: 'API client', role: 'client', partition: 0, note: 'Sends requests with an API key' },
			{
				id: 'gateway',
				label: 'API gateway',
				role: 'service',
				partition: 1,
				responsibilities: ['Authenticate the caller', 'Build the limit key', 'Return 429 with Retry-After'],
			},
			{ id: 'limiter', label: 'Rate limiter', role: 'service', partition: 2, note: 'Token bucket check on every request' },
			{ id: 'store', label: 'Counter store', role: 'cache', partition: 3, note: 'One bucket per key', design: 'redis' },
			{ id: 'orders', label: 'Order service', role: 'service', partition: 3, note: 'Runs only when the request is allowed' },
			{ id: 'model', label: 'rl:{scope}:{identity}:{route}', role: 'store', annotation: true, beside: 'store', note: 'value: { tokens, updated_at }' },
		],
		edges: [
			{ from: 'client', to: 'gateway', label: 'GET /v1/orders', kind: 'request' },
			{ from: 'gateway', to: 'limiter', label: 'check(key)', kind: 'request' },
			{ from: 'limiter', to: 'store', label: 'EVAL token_bucket', kind: 'write' },
			{ from: 'store', to: 'limiter', label: 'allowed, tokens left', kind: 'response' },
			{ from: 'limiter', to: 'gateway', label: 'allow or 429', kind: 'response' },
			{ from: 'gateway', to: 'orders', label: 'forward when allowed', kind: 'request' },
			{ from: 'orders', to: 'gateway', label: '200 OK', kind: 'response' },
			{ from: 'gateway', to: 'client', label: '200 or 429', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Count requests per caller per window and refuse the ones over budget with a clear status and a retry hint.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Use a token bucket so a quiet client can burst, and keep the read, the refill, and the take in one atomic step in the shared store.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Fail open when the store is down, split a hot key across buckets, and run a local per-server bucket in front of the shared one for the endpoints that cannot pay a network hop.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'client', label: 'API client', role: 'client', note: 'Sends each request with its API key', partition: 0 },
			{ id: 'edge', label: 'CDN and edge', role: 'external', note: 'Absorbs obvious abuse before it reaches an origin', partition: 1 },
			{ id: 'lb', label: 'Load balancer', role: 'service', note: 'Spreads the fleet, one limiter process per host', partition: 1 },
			{
				id: 'gateway',
				label: 'API gateway',
				role: 'service',
				responsibilities: ['Authenticate the caller', 'Build the limit key', 'Return 429 with Retry-After'],
				partition: 2,
			},
			{
				id: 'limiter',
				label: 'Rate limiter',
				role: 'service',
				responsibilities: ['Evaluate the token bucket', 'Share one counter across the fleet'],
				partition: 3,
			},
			{ id: 'rules', label: 'Rules store', role: 'store', note: 'The limit per plan and route, read per check', partition: 3 },
			{ id: 'redis', label: 'Counter store', role: 'cache', note: 'Redis Cluster, the shared bucket', design: 'redis', partition: 4 },
			{ id: 'replica', label: 'Replica', role: 'cache', note: 'Serves reads and takes over a lost shard', partition: 4 },
			{ id: 'orders', label: 'Orders service', role: 'service', note: 'Runs only when the request is allowed', partition: 3 },
			{ id: 'metrics', label: 'Metrics store', role: 'store', note: 'Allowed, rejected, buckets near empty', partition: 4 },
			{ id: 'alerts', label: 'Alerting', role: 'service', note: 'Fires when rejections or store latency spike', partition: 5 },
			{
				id: 'schema',
				label: 'rl:{scope}:{identity}:{route}\nvalue: { tokens, updated_at }',
				role: 'store',
				annotation: true,
				beside: 'redis',
				partition: 4,
			},
		],
		edges: [
			{ from: 'client', to: 'edge', label: 'HTTPS', kind: 'request' },
			{ from: 'edge', to: 'lb', label: 'forwarded request', kind: 'request' },
			{ from: 'lb', to: 'gateway', label: 'HTTP', kind: 'request' },
			{ from: 'gateway', to: 'limiter', label: 'check the key', kind: 'request' },
			{ from: 'limiter', to: 'rules', label: 'load the rule', kind: 'read' },
			{ from: 'limiter', to: 'redis', label: 'EVAL token_bucket', kind: 'write' },
			{ from: 'redis', to: 'replica', label: 'replicate stream', kind: 'async' },
			{ from: 'limiter', to: 'gateway', label: 'allow or 429', kind: 'response' },
			{ from: 'gateway', to: 'orders', label: 'forward when allowed, 200 OK', kind: 'request' },
			{ from: 'limiter', to: 'metrics', label: 'export counters', kind: 'async' },
			{ from: 'metrics', to: 'alerts', label: 'threshold', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Cloudflare Rate Limiting, Envoy and NGINX limit filters, Kong and AWS API Gateway usage plans, and Redis (or Memcached) behind a Lua or C token bucket.',
		explainInFive: [
			'A rate limiter holds each caller to a number of requests per window across the whole fleet, not per server.',
			'The count lives in one shared store so adding servers does not add allowance.',
			'A token bucket refills at a fixed rate and each request takes one token, so a quiet client can spend a small burst.',
			'The check is a read, a refill, and a decrement, and it has to be atomic or two requests both spend the last token.',
			'When the store is down the limiter fails open, because losing the limit briefly is safer than refusing every request.',
		],
		productionFailure:
			'The limiter itself becomes the outage: a synchronous store call on every request, or a strict failure mode, turns a small dependency into a site-wide refusal.',
		why: [
			'The count is shared and the clock is not. A per-server limit lets a client multiply its allowance by the number of servers, which is exactly what the shared store exists to stop, and why services like Cloudflare and Envoy ship the limit at the edge and in the proxy rather than in the application.',
			'The check sits on the hot path of every request, so it is one round trip with the whole check in a single atomic script, not a read, a compute, and a write. That shape is why Redis and a Lua script show up in the real products.',
			'The bucket refills over time instead of resetting on a wall-clock window, because a fixed window lets a client spend the full allowance at the end of one window and again at the start of the next, so the effective rate is double the stated one at the boundary.',
			'A 429 with Retry-After is the only failure a client can act on. A silent drop looks like an outage to the caller and to the on-call engineer, so the design returns the reason, not just the refusal.',
			'It fails open when the store is unreachable. A minute of unlimited traffic beats refusing every request while the store is down, and that trade is the one every managed limiter takes by default.',
		],
	},
};

export const webCrawler: Design = {
	id: 'web-crawler',
	slug: 'web-crawler',
	title: 'Design a web crawler',
	lede: 'Copy a moving web without overloading the sites or fetching the same page twice.',
	modules: ['32', '38', '40', '44'],
	kind: 'product',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: ['distributed-log', 'object-store-component', 'key-value-store-component'],
	patterns: ['backpressure', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'seeds', label: 'Seed set', role: 'client', partition: 0, note: 'Starting urls' },
			{ id: 'frontier', label: 'Frontier', role: 'service', partition: 1, responsibilities: ['Prioritize urls', 'Enforce per-host budget', 'Dedupe'] },
			{ id: 'fetcher', label: 'Fetcher fleet', role: 'service', partition: 2, note: 'Polite HTTP requests' },
			{ id: 'pages', label: 'Page store', role: 'store', partition: 3, note: 'Fetched content', design: 'object-store-component' },
			{ id: 'links', label: 'Discovered links', role: 'queue', partition: 3, note: 'New urls', design: 'distributed-log' },
			{ id: 'seen', label: 'Seen set', role: 'store', partition: 4, note: 'url hash set', design: 'key-value-store-component' },
		],
		edges: [
			{ from: 'seeds', to: 'frontier', label: 'enqueue seeds', kind: 'write' },
			{ from: 'frontier', to: 'fetcher', label: 'next url', kind: 'request' },
			{ from: 'fetcher', to: 'pages', label: 'PUT page', kind: 'write' },
			{ from: 'fetcher', to: 'links', label: 'extract links', kind: 'async' },
			{ from: 'links', to: 'frontier', label: 'enqueue unseen', kind: 'async' },
			{ from: 'frontier', to: 'seen', label: 'check url', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Start from a seed set, fetch each page, extract its links, and add new ones to a frontier queue.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Dedupe urls and content, respect robots and per-host politeness, and store the fetched pages in an object store.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Prioritise and refresh by change rate, cap per-host concurrency, and recover a frontier that is larger than memory without re-fetching the web.',
		},
	],
	anchors: {
		whereItRuns:
			'Googlebot and Bingbot run at web scale. Common Crawl publishes one. Locally it is a polite client over an object store like S3 or R2.',
		explainInFive: [
			'A crawler copies the web by following links from a seed set.',
			'It keeps a frontier of urls to fetch, dedupes them, and extracts more links from each page.',
			'It respects robots and per-host rate limits so it does not overload a site.',
			'Pages are stored durably, usually in an object store, and indexed for search.',
			'The hard part is the scale of the frontier and avoiding re-fetching pages that have not changed.',
		],
		productionFailure:
			'A crawler that ignores per-host limits floods one site, gets blocked or banned, and the crawl loop tightens into a retry storm.',
	},
};

export const distributedMessageQueue: Design = {
	id: 'distributed-message-queue',
	slug: 'distributed-message-queue',
	title: 'Design a distributed message queue',
	lede: 'Store an ordered, durable, replayable stream that many consumers read independently.',
	modules: ['38', '47'],
	kind: 'product',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: ['message-queue', 'distributed-log'],
	patterns: ['partitioning', 'replication', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'producer', label: 'Producer', role: 'client', partition: 0, note: 'Appends records' },
			{ id: 'broker', label: 'Broker', role: 'service', partition: 1, responsibilities: ['Append to a partition', 'Replicate before ack'] },
			{ id: 'log', label: 'Partition log', role: 'queue', partition: 2, note: 'Append-only segments', design: 'distributed-log' },
			{ id: 'replica', label: 'Follower', role: 'store', partition: 3, note: 'Replicated copy', design: 'message-queue' },
			{ id: 'consumer', label: 'Consumer group', role: 'service', partition: 4, note: 'Reads at its own offset' },
			{ id: 'model', label: 'topic / partition / offset', role: 'store', annotation: true, beside: 'log' },
		],
		edges: [
			{ from: 'producer', to: 'broker', label: 'produce(key, value)', kind: 'write' },
			{ from: 'broker', to: 'log', label: 'append record', kind: 'write' },
			{ from: 'broker', to: 'replica', label: 'replicate', kind: 'async' },
			{ from: 'broker', to: 'producer', label: 'offset', kind: 'response' },
			{ from: 'consumer', to: 'log', label: 'fetch(offset)', kind: 'read' },
			{ from: 'consumer', to: 'broker', label: 'commit offset', kind: 'write' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Append a record durably and let a consumer read it at its own position, so a producer and a consumer move at different speeds.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Partition the topic for scale, keep order within a partition, and replicate so a broker loss does not lose a record.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Choose the partition key to match the ordering a consumer needs, make consumers idempotent because delivery is at-least-once, and set retention so a stalled consumer does not grow the log without bound.',
		},
	],
	anchors: {
		whereItRuns:
			'Apache Kafka and Redpanda, Amazon Kinesis and SQS, Apache Pulsar, and Cloudflare Queues. The log is the shape Kafka described.',
		explainInFive: [
			'A distributed message queue is an append-only log that many consumers read independently.',
			'The topic is partitioned, so the log scales and order is preserved within a partition.',
			'A consumer reads at its own offset and commits as it processes, so it can replay or resume.',
			'Records are replicated, so a broker loss does not lose a write.',
			'The hard parts are ordering across partitions and at-least-once delivery, which makes the consumer idempotent.',
		],
		productionFailure:
			'A consumer processes a batch and dies before committing, so on restart it reprocesses and applies the same work twice unless the consumer is idempotent.',
	},
};

export const objectStore: Design = {
	id: 'object-store',
	slug: 'object-store',
	title: 'Design an object store',
	lede: 'Store immutable blobs under a key, durable and cheap, with no database in the path.',
	modules: ['37', '44'],
	kind: 'product',
	domain: 'Storage and files',
	difficulty: 'senior',
	components: ['object-store-component', 'key-value-store-component'],
	patterns: ['partitioning', 'replication', 'consistency-models'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'PUT and GET by key' },
			{ id: 'gateway', label: 'Storage gateway', role: 'service', partition: 1, responsibilities: ['Chunk the object', 'Checksum each chunk', 'Write placement'] },
			{ id: 'meta', label: 'Metadata service', role: 'service', partition: 2, note: 'key to chunk list', design: 'key-value-store-component' },
			{ id: 'disk', label: 'Chunk store', role: 'store', partition: 3, note: 'Chunks on many disks', design: 'object-store-component' },
			{ id: 'model', label: 'key -> [ chunk_id ]', role: 'store', annotation: true, beside: 'meta' },
		],
		edges: [
			{ from: 'client', to: 'gateway', label: 'PUT /bucket/key', kind: 'write' },
			{ from: 'gateway', to: 'disk', label: 'write chunks', kind: 'write' },
			{ from: 'gateway', to: 'meta', label: 'commit object', kind: 'write' },
			{ from: 'client', to: 'gateway', label: 'GET /bucket/key', kind: 'read' },
			{ from: 'gateway', to: 'meta', label: 'lookup placement', kind: 'read' },
			{ from: 'gateway', to: 'disk', label: 'stream chunks', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Store an object under a key and return it by key, with the bytes kept apart from the metadata that says where they are.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Split objects into chunks, spread the chunks across many disks for durability, and keep a strongly consistent metadata map from key to chunks.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Make uploads durable in a staging area and commit with the metadata write so a partial upload leaves no orphan record, and reclaim unreferenced chunks with a garbage collector.',
		},
	],
	anchors: {
		whereItRuns:
			'Amazon S3, Cloudflare R2, Google Cloud Storage, Azure Blob Storage, and MinIO. The chunk-and-metadata split is the shape S3 and Haystack describe.',
		explainInFive: [
			'An object store keeps immutable blobs under a key and returns them over HTTP.',
			'The bytes are split into chunks and spread across many disks for durability.',
			'A metadata service maps each key to the list of chunks that make up the object.',
			'Objects are immutable, so a write is a new set of chunks and one metadata swap.',
			'The hard part is durability across disk loss and a partial upload that leaves no committed object.',
		],
		productionFailure:
			'A partial upload leaves chunks on disk with no metadata record, so the storage fills with orphans unless uploads stage and commit atomically and a collector reclaims the rest.',
	},
};

export const notificationService: Design = {
	id: 'notification-service',
	slug: 'notification-service',
	title: 'Design a notification service',
	lede: 'Fan one event out to millions over channels you do not control, without losing or doubling a delivery.',
	modules: ['38', '47', '50'],
	kind: 'product',
	domain: 'Messaging and realtime',
	difficulty: 'mid',
	components: ['distributed-log', 'notification-gateway', 'message-queue'],
	patterns: ['fan-out', 'idempotency', 'dead-letter-queue'],
	graph: {
		nodes: [
			{ id: 'event', label: 'Event source', role: 'client', partition: 0, note: 'Publishes one event' },
			{
				id: 'svc',
				label: 'Notification service',
				role: 'service',
				partition: 1,
				responsibilities: ['Resolve preferences', 'Build one message per channel', 'Dedupe by event id'],
			},
			{ id: 'log', label: 'Event stream', role: 'queue', partition: 2, note: 'Keyed by recipient', design: 'distributed-log' },
			{ id: 'queue', label: 'Per-channel queue', role: 'queue', partition: 3, note: 'Isolates each provider', design: 'message-queue' },
			{ id: 'gateway', label: 'Notification gateway', role: 'service', partition: 4, note: 'APNs, FCM, Twilio, email', design: 'notification-gateway' },
			{ id: 'dlq', label: 'Dead letter queue', role: 'queue', partition: 5, note: 'Poison messages', design: 'message-queue' },
		],
		edges: [
			{ from: 'event', to: 'log', label: 'publish event', kind: 'async' },
			{ from: 'log', to: 'svc', label: 'consume', kind: 'async' },
			{ from: 'svc', to: 'queue', label: 'enqueue per channel', kind: 'write' },
			{ from: 'queue', to: 'gateway', label: 'send', kind: 'request' },
			{ from: 'gateway', to: 'queue', label: 'receipt or error', kind: 'response' },
			{ from: 'queue', to: 'dlq', label: 'after N retries', kind: 'async' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Take an event, choose the channels and the recipient, and hand each message to the provider for that channel.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Queue per channel, dedupe by event id, and track a delivery receipt so a retry does not double-send.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Respect per-channel and per-user limits, back off on provider errors, and park poisoned messages in a dead-letter queue instead of blocking the stream.',
		},
	],
	anchors: {
		whereItRuns:
			'APNs, Firebase Cloud Messaging, Twilio, and Amazon SES or SNS are the real channels, behind a queue like SQS or Kafka and a fan-out worker.',
		explainInFive: [
			'A notification service turns one event into messages over push, email, SMS, and in-app.',
			'It fans out to the channels for each recipient and hands each message to the provider that owns that channel.',
			'Delivery is at-least-once, so a message carries an id and a confirmed send is deduped; a send whose outcome is unknown is retried, so an email can still arrive twice.',
			'Provider errors are retried with backoff, and a message that keeps failing goes to a dead-letter queue.',
			'The hard part is delivery over channels you do not control, not the fan-out.',
		],
		productionFailure:
			'A provider starts failing slowly, retries pile up with no backoff, and the queue saturates, so unrelated notifications stop flowing too.',
	},
};

export const chat: Design = {
	id: 'chat',
	slug: 'chat',
	title: 'Design a chat service',
	lede: 'Deliver messages in order, once, to clients that go offline and come back, over connections that drop.',
	modules: ['38', '40'],
	kind: 'product',
	domain: 'Messaging and realtime',
	difficulty: 'senior',
	components: ['distributed-log', 'redis', 'wide-column-store'],
	patterns: ['idempotency', 'exactly-once'],
	graph: {
		nodes: [
			{ id: 'sender', label: 'Sender', role: 'client', partition: 0, note: 'Holds a live connection' },
			{ id: 'gateway', label: 'Connection gateway', role: 'service', partition: 1, responsibilities: ['Map user to connection', 'Ack on delivery'] },
			{ id: 'msg', label: 'Message service', role: 'service', partition: 2, note: 'Assigns a per-conversation seq' },
			{ id: 'store', label: 'Message store', role: 'store', partition: 3, note: 'conv_id, seq', design: 'wide-column-store' },
			{ id: 'fanout', label: 'Group fan-out', role: 'queue', partition: 3, note: 'One event per member', design: 'distributed-log' },
			{ id: 'presence', label: 'Presence', role: 'cache', partition: 4, note: 'Online and typing', design: 'redis' },
			{ id: 'receiver', label: 'Recipient', role: 'client', partition: 5, note: 'May be offline' },
		],
		edges: [
			{ from: 'sender', to: 'gateway', label: 'WS message', kind: 'request' },
			{ from: 'gateway', to: 'msg', label: 'store(conv, body)', kind: 'write' },
			{ from: 'msg', to: 'store', label: 'append seq', kind: 'write' },
			{ from: 'msg', to: 'fanout', label: 'publish to members', kind: 'async' },
			{ from: 'fanout', to: 'gateway', label: 'deliver to each member', kind: 'async' },
			{ from: 'gateway', to: 'receiver', label: 'deliver + ack', kind: 'request' },
			{ from: 'gateway', to: 'presence', label: 'presence update', kind: 'write' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Keep a connection per client, route a message to the recipient, and store it so an offline client can catch up.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Give every message a per-conversation sequence number so the client can order and dedupe, and store the offline backlog durably.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Fan a group message out through a log, ack on delivery not on send, and reconcile across regions so a reconnect never loses or doubles a message.',
		},
	],
	anchors: {
		whereItRuns:
			'WhatsApp and Signal use a connection gateway with per-conversation ids, and Kafka or a similar log fans group messages; Redis holds presence.',
		explainInFive: [
			'Chat keeps a live connection per client and delivers each message to the right recipient.',
			'A message needs a per-conversation order, so it carries a sequence number the client can sort and dedupe by.',
			'When a client is offline its messages wait in a durable store and replay on reconnect.',
			'A group message fans out through a log so every member gets it once without the sender waiting on all of them.',
			'The hard part is exactly-once delivery across reconnects and regions, not the single send.',
		],
		productionFailure:
			'A reconnecting client replays a backlog and double-delivers, or a region failover drops the in-flight messages, because ack was on send rather than on delivery.',
	},
};

export const newsFeed: Design = {
	id: 'news-feed',
	slug: 'news-feed',
	title: 'Design a news feed',
	lede: 'Fan a post out to millions of followers, most of whom are not online, without reading everything on read.',
	modules: ['37', '38'],
	kind: 'product',
	domain: 'Social and feeds',
	difficulty: 'mid',
	components: ['redis', 'distributed-log', 'wide-column-store'],
	patterns: ['fan-out', 'caching-strategies'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Reader', role: 'client', partition: 0, note: 'Opens the feed' },
			{ id: 'feedsvc', label: 'Feed service', role: 'service', partition: 1, responsibilities: ['Merge precomputed and pulled posts', 'Hydrate ids'] },
			{ id: 'fanout', label: 'Fan-out workers', role: 'service', partition: 2, note: 'Push a post to followers' },
			{ id: 'timeline', label: 'Timeline store', role: 'cache', partition: 3, note: 'Post ids per user', design: 'redis' },
			{ id: 'posts', label: 'Post store', role: 'store', partition: 3, note: 'The post body', design: 'wide-column-store' },
			{ id: 'stream', label: 'post.created', role: 'queue', partition: 2, note: 'Fan-out stream', design: 'distributed-log' },
			{ id: 'model', label: 'feed:{user} -> [ (ts, post_id) ]', role: 'store', annotation: true, beside: 'timeline' },
		],
		edges: [
			{ from: 'client', to: 'feedsvc', label: 'GET /v1/feed', kind: 'request' },
			{ from: 'feedsvc', to: 'timeline', label: 'top N ids', kind: 'read' },
			{ from: 'feedsvc', to: 'posts', label: 'hydrate ids', kind: 'read' },
			{ from: 'feedsvc', to: 'client', label: 'items + cursor', kind: 'response' },
			{ from: 'stream', to: 'fanout', label: 'consume event', kind: 'async' },
			{ from: 'fanout', to: 'timeline', label: 'insert post_id', kind: 'write' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Store posts once and assemble each follower timeline, choosing between push at write time and pull at read time.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Push to active followers and pull for the rest, so a celebrity post does not fan out to millions of idle mailboxes.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Keep a hot timeline in memory, page by cursor, and blend a ranked slice with the raw feed so a fresh post is never missed.',
		},
	],
	anchors: {
		whereItRuns:
			'Redis sorted sets for timelines, Kafka or Kinesis for the fan-out stream, and a columnar store for the archive, the shape Facebook and Twitter describe.',
		explainInFive: [
			'A feed shows each reader the posts of the people they follow, newest or ranked first.',
			'Fan-out on write pushes each post into every follower timeline, which is fast to read and expensive for a large account.',
			'Fan-out on read assembles the timeline at open time, which is cheap to write and slow for a reader who follows many people.',
			'The usual answer is a hybrid: push for ordinary accounts, pull and merge for the accounts with millions of followers.',
			'The hard part is the hot celebrity write and the freshness of the merge, not the storage.',
		],
		productionFailure:
			'A celebrity post or a retry storm fans out to millions of timelines at once and saturates the write path, so the feed stalls for everyone.',
	},
};

export const photoFeed: Design = {
	id: 'photo-feed',
	slug: 'photo-feed',
	title: 'Design a photo feed',
	lede: 'Upload photos and serve a fresh, ranked feed to a huge read-heavy audience.',
	modules: ['37', '38', '44'],
	kind: 'product',
	domain: 'Social and feeds',
	difficulty: 'mid',
	components: ['object-store-component', 'cdn', 'redis'],
	patterns: ['fan-out', 'caching-strategies'],
	graph: {
		nodes: [
			{ id: 'client', label: 'App', role: 'client', partition: 0, note: 'Uploads and scrolls' },
			{ id: 'upload', label: 'Upload service', role: 'service', partition: 1, responsibilities: ['Store the original', 'Enqueue a resize job'] },
			{ id: 'media', label: 'Media store', role: 'store', partition: 2, note: 'Originals and derivatives', design: 'object-store-component' },
			{ id: 'cdn', label: 'CDN', role: 'cache', partition: 3, note: 'Serves photos near the reader', design: 'cdn' },
			{ id: 'feed', label: 'Feed service', role: 'service', partition: 2, note: 'Returns post ids' },
			{ id: 'fanout', label: 'Fan-out worker', role: 'service', partition: 2, note: 'Writes a post ref to follower feeds' },
			{ id: 'timeline', label: 'Timeline store', role: 'cache', partition: 4, note: 'Ranked post ids', design: 'redis' },
		],
		edges: [
			{ from: 'client', to: 'upload', label: 'POST /v1/photos', kind: 'write' },
			{ from: 'upload', to: 'media', label: 'store original', kind: 'write' },
			{ from: 'upload', to: 'fanout', label: 'enqueue resize + fan-out', kind: 'async' },
			{ from: 'fanout', to: 'timeline', label: 'insert post ref', kind: 'write' },
			{ from: 'client', to: 'feed', label: 'GET /v1/feed', kind: 'request' },
			{ from: 'feed', to: 'timeline', label: 'ranked ids', kind: 'read' },
			{ from: 'feed', to: 'client', label: 'items + photo_url', kind: 'response' },
			{ from: 'client', to: 'cdn', label: 'GET /p_9.jpg', kind: 'read' },
			{ from: 'cdn', to: 'media', label: 'fetch on miss', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Store the photo in an object store and the feed as a list of photo ids, and serve the bytes from a CDN.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Produce resized derivatives asynchronously so upload stays fast, and fan the post out to follower feeds as references.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Keep a viral photo off the origin with a long CDN ttl, and handle a delete by reference so the feed holds ids and a removed post is skipped on read.',
		},
	],
	anchors: {
		whereItRuns:
			'Instagram, an object store like S3 or R2 for the bytes, a CDN for delivery, and Redis sorted sets for the ranked feed.',
		explainInFive: [
			'A photo feed uploads photos and serves a ranked feed of references to them.',
			'The photos live in an object store and are served from a CDN, so the feed database holds only ids.',
			'Resized derivatives are produced asynchronously, so upload returns before the resizes finish.',
			'The feed is a fan-out problem like any other, with a pull fallback for the largest accounts.',
			'The hard part is a viral photo, which the edge cache absorbs so the origin is hit once.',
		],
		productionFailure:
			'A viral photo with no edge caching sends every view to the origin and the object store, so one popular post can take the service down.',
	},
};

export const activityFeed: Design = {
	id: 'activity-feed',
	slug: 'activity-feed',
	title: 'Design an activity feed',
	lede: 'Ingest activities and show a social feed and leaderboards over them.',
	modules: ['37', '38'],
	kind: 'product',
	domain: 'Social and feeds',
	difficulty: 'mid',
	components: ['distributed-log', 'stream-processor', 'redis'],
	patterns: ['fan-out', 'materialized-views'],
	graph: {
		nodes: [
			{ id: 'client', label: 'App', role: 'client', partition: 0, note: 'Records an activity' },
			{ id: 'svc', label: 'Activity service', role: 'service', partition: 1, responsibilities: ['Validate the activity', 'Publish an event'] },
			{ id: 'log', label: 'activity.created', role: 'queue', partition: 2, note: 'The activity stream', design: 'distributed-log' },
			{ id: 'fanout', label: 'Fan-out workers', role: 'service', partition: 3, note: 'Write follower feeds' },
			{ id: 'agg', label: 'Aggregator', role: 'service', partition: 3, note: 'Update leaderboards', design: 'stream-processor' },
			{ id: 'board', label: 'Leaderboard store', role: 'cache', partition: 4, note: 'Ranked totals', design: 'redis' },
		],
		edges: [
			{ from: 'client', to: 'svc', label: 'POST /v1/activities', kind: 'write' },
			{ from: 'svc', to: 'log', label: 'publish event', kind: 'async' },
			{ from: 'log', to: 'fanout', label: 'consume', kind: 'async' },
			{ from: 'log', to: 'agg', label: 'consume', kind: 'async' },
			{ from: 'agg', to: 'board', label: 'update totals', kind: 'write' },
			{ from: 'client', to: 'board', label: 'GET /leaderboards', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Take an activity with metrics, put it in the follower feed, and add it to a running total for the leaderboard.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Feed both the feed and the leaderboard from one event stream, so both views derive from the same facts and only their freshness differs.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Absorb the burst when thousands finish at once, let the leaderboard lag the feed a few seconds, and break rank ties on a stable key so the order does not jump.',
		},
	],
	anchors: {
		whereItRuns:
			'Strava, a log like Kafka for the activity stream, a stream processor for the aggregates, and a sorted set or a columnar store for the leaderboards.',
		explainInFive: [
			'An activity feed ingests recorded efforts and shows a social feed and leaderboards over them.',
			'One event stream feeds both views, so the feed and the leaderboards are built from the same facts.',
			'The feed is a fan-out on write, with a pull fallback for the largest accounts.',
			'The leaderboards are materialized views, kept current by a stream processor over the same stream.',
			'The hard part is a burst of finishes, which the log absorbs while the processors drain it.',
		],
		productionFailure:
			'Thousands finish a race at once and the stream backs up, so both the feed and the leaderboard lag and the rank order jumps between reads without a stable tie-break.',
	},
};

export const distributedCounter: Design = {
	id: 'distributed-counter',
	slug: 'distributed-counter',
	title: 'Design a distributed counter',
	lede: 'Count likes or views at high write volume without a single hot row.',
	modules: ['37', '38'],
	kind: 'product',
	domain: 'Social and feeds',
	difficulty: 'mid',
	components: ['redis', 'distributed-log'],
	patterns: ['hot-keys', 'partitioning'],
	graph: {
		nodes: [
			{ id: 'client', label: 'App', role: 'client', partition: 0, note: 'Sends a like' },
			{ id: 'svc', label: 'Counter service', role: 'service', partition: 1, responsibilities: ['Pick a shard', 'Apply the delta'] },
			{ id: 'shards', label: 'Counter shards', role: 'cache', partition: 2, note: 'Partial counts', design: 'redis' },
			{ id: 'log', label: 'Increment stream', role: 'queue', partition: 3, note: 'Durable deltas', design: 'distributed-log' },
			{ id: 'model', label: 'counter -> [ shard_delta ]', role: 'store', annotation: true, beside: 'shards', note: 'sum on read, cached briefly' },
		],
		edges: [
			{ from: 'client', to: 'svc', label: 'POST /counters/{id}/incr', kind: 'write' },
			{ from: 'svc', to: 'log', label: 'append delta (durable first)', kind: 'write' },
			{ from: 'log', to: 'shards', label: 'apply to shard', kind: 'async' },
			{ from: 'client', to: 'svc', label: 'GET /counters/{id}', kind: 'read' },
			{ from: 'shards', to: 'svc', label: 'sum shards', kind: 'read' },
			{ from: 'svc', to: 'client', label: 'total', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Count each event, but spread the increments across several places and sum them on read so no single row takes every write.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Pick the shard by a key that spreads the load, cache the summed total for a second, and replicate the shards so a loss keeps the count.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Watch for a hot shard, fold shards back as the write rate falls, and use a sketch for a distinct count where an exact total is not required.',
		},
	],
	anchors: {
		whereItRuns:
			'Instagram and Twitter like and view counts, Redis INCR across shards, and a count-min or HyperLogLog sketch where an estimate is enough.',
		explainInFive: [
			'A distributed counter counts likes or views at high write volume.',
			'One row per counter cannot absorb every write, so the count is sharded.',
			'A write picks a shard by a spreading key, and a read sums the shards.',
			'The sum is cached briefly, which bounds the read cost and the staleness.',
			'The hard part is a hot shard, and where exactness is not required, a sketch in fixed memory.',
		],
		productionFailure:
			'A viral post makes one counter a hot row, and every like writes it, so the counter becomes the bottleneck until the count is sharded.',
	},
};

export const autocomplete: Design = {
	id: 'autocomplete',
	slug: 'autocomplete',
	title: 'Design search autocomplete',
	lede: 'Answer a keystroke with the top completions before the user types the next key.',
	modules: ['32', '38', '46'],
	kind: 'product',
	domain: 'Search and discovery',
	difficulty: 'mid',
	components: ['redis', 'search-index', 'distributed-log'],
	patterns: ['caching-strategies', 'partitioning'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Search box', role: 'client', partition: 0, note: 'Debounces keystrokes' },
			{ id: 'svc', label: 'Suggest service', role: 'service', partition: 1, responsibilities: ['Look up the prefix', 'Return the top completions'] },
			{ id: 'trie', label: 'Prefix index', role: 'cache', partition: 2, note: 'In-memory trie', design: 'redis' },
			{ id: 'index', label: 'Completion store', role: 'store', partition: 3, note: 'Prefix to ranked completions', design: 'search-index' },
			{ id: 'log', label: 'Query log', role: 'queue', partition: 2, note: 'Accepted queries', design: 'distributed-log' },
			{ id: 'model', label: 'prefix -> [ (query, score) ]', role: 'store', annotation: true, beside: 'trie' },
		],
		edges: [
			{ from: 'client', to: 'svc', label: 'GET /v1/suggest?q=', kind: 'request' },
			{ from: 'svc', to: 'trie', label: 'prefix lookup', kind: 'read' },
			{ from: 'trie', to: 'svc', label: 'top completions', kind: 'response' },
			{ from: 'svc', to: 'client', label: 'suggestions', kind: 'response' },
			{ from: 'client', to: 'log', label: 'accepted query', kind: 'async' },
			{ from: 'log', to: 'index', label: 'rebuild scores', kind: 'async' },
			{ from: 'index', to: 'trie', label: 'publish new snapshot', kind: 'async' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Turn a partial prefix into the top few completions, ranked by how often people pick them.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Store prefixes in a trie or a prefix index, cache the hot ones, and count picks offline to keep the ranking fresh.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Serve from memory at the edge, debounce and cancel in-flight requests, and shard the index so one prefix hot spot does not stall the rest.',
		},
	],
	anchors: {
		whereItRuns:
			'Elasticsearch completion suggesters, a Redis-backed trie, or a purpose-built prefix service; Cloudflare or CDN caches absorb the hot prefixes.',
		explainInFive: [
			'Autocomplete turns a prefix into the top few completions before the next keystroke.',
			'It stores prefixes with their counts and ranks by how often each is picked.',
			'The hot prefixes are cached close to the user so the answer is instant.',
			'Counts are updated offline in batches so the ranking stays fresh without slowing the read.',
			'The hard part is latency under a keystroke and a hot prefix, not the ranking.',
		],
		productionFailure:
			'Every keystroke fires a request with no debounce or cancellation, so a fast typist floods the service and the suggestions lag behind the typing.',
	},
};

export const search: Design = {
	id: 'search',
	slug: 'search',
	title: 'Design a web search engine',
	lede: 'Crawl, index, and rank the web, then answer queries in milliseconds.',
	modules: ['32', '38'],
	kind: 'product',
	domain: 'Search and discovery',
	difficulty: 'senior',
	components: ['search-index', 'distributed-log', 'object-store-component'],
	patterns: ['partitioning', 'replication'],
	graph: {
		nodes: [
			{ id: 'user', label: 'User', role: 'client', partition: 0, note: 'Types a query' },
			{ id: 'query', label: 'Query service', role: 'service', partition: 1, responsibilities: ['Parse the query', 'Fan out to shards', 'Merge and rank'] },
			{ id: 'indexer', label: 'Indexer', role: 'service', partition: 2, note: 'Builds postings off the log' },
			{ id: 'index', label: 'Index shards', role: 'store', partition: 3, note: 'Inverted index', design: 'search-index' },
			{ id: 'docs', label: 'Document store', role: 'store', partition: 3, note: 'Fetched pages', design: 'object-store-component' },
			{ id: 'log', label: 'Index stream', role: 'queue', partition: 2, note: 'Document changes', design: 'distributed-log' },
		],
		edges: [
			{ from: 'user', to: 'query', label: 'GET /v1/search?q=', kind: 'request' },
			{ from: 'query', to: 'index', label: 'term lookup', kind: 'read' },
			{ from: 'index', to: 'query', label: 'postings', kind: 'response' },
			{ from: 'query', to: 'docs', label: 'hydrate snippets', kind: 'read' },
			{ from: 'query', to: 'user', label: 'ranked results', kind: 'response' },
			{ from: 'log', to: 'indexer', label: 'consume', kind: 'async' },
			{ from: 'indexer', to: 'index', label: 'write postings', kind: 'write' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Build an inverted index from terms to documents and rank the matching documents by relevance.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Shard the index so each query fans out to a few nodes, and keep it fresh by indexing each change from a log rather than dual-writing.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Tune ranking and recall together, keep a replica per shard, and rebuild an index behind an alias so a reindex never breaks a live query.',
		},
	],
	anchors: {
		whereItRuns:
			'Elasticsearch, OpenSearch, or Solr hold the inverted index; a log like Kafka feeds it and CDC keeps it in sync, the shape of a search platform.',
		explainInFive: [
			'A search engine turns a query into a ranked list of matching documents in milliseconds.',
			'It stores an inverted index from terms to documents so a query does not scan everything.',
			'The index is sharded so a query fans out to a few nodes, and replicated so a node loss is survivable.',
			'Freshness comes from indexing each change off a log, not from writing to the store and the index at once.',
			'The hard part is ranking quality and keeping the index fresh without hurting query latency.',
		],
		productionFailure:
			'A reindex or a mapping change runs against the live index and every query slows or fails, because there was no alias to swap behind.',
	},
};

export const postSearch: Design = {
	id: 'post-search',
	slug: 'post-search',
	title: 'Design post search',
	lede: 'Index a stream of posts and search them with filters and ranking.',
	modules: ['32', '38'],
	kind: 'product',
	domain: 'Search and discovery',
	difficulty: 'mid',
	components: ['search-index', 'distributed-log', 'relational-database'],
	patterns: ['cqrs', 'partitioning'],
	graph: {
		nodes: [
			{ id: 'app', label: 'App', role: 'client', partition: 0, note: 'Writes and searches posts' },
			{ id: 'postsvc', label: 'Post service', role: 'service', partition: 1, responsibilities: ['Write the post and an outbox event in one transaction'] },
			{ id: 'store', label: 'Post store', role: 'store', partition: 2, note: 'Source of truth', design: 'relational-database' },
			{ id: 'outbox', label: 'Outbox', role: 'store', partition: 2, note: 'Event in the same commit', design: 'relational-database' },
			{ id: 'log', label: 'Post stream', role: 'queue', partition: 3, note: 'post.created', design: 'distributed-log' },
			{ id: 'indexer', label: 'Indexer', role: 'service', partition: 4, note: 'Writes documents' },
			{ id: 'index', label: 'Search index', role: 'store', partition: 5, note: 'Inverted index', design: 'search-index' },
		],
		edges: [
			{ from: 'app', to: 'postsvc', label: 'POST /v1/posts', kind: 'write' },
			{ from: 'postsvc', to: 'store', label: 'INSERT post', kind: 'write' },
			{ from: 'postsvc', to: 'outbox', label: 'INSERT event (same txn)', kind: 'write' },
			{ from: 'outbox', to: 'log', label: 'relay publish', kind: 'async' },
			{ from: 'log', to: 'indexer', label: 'consume', kind: 'async' },
			{ from: 'indexer', to: 'index', label: 'index document', kind: 'write' },
			{ from: 'app', to: 'index', label: 'GET /v1/search/posts', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Index each post as it is written and search the index by text and filters, keeping the post store as the source of truth.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Feed the index from the change log rather than dual-writing, so a failure between the store and the index cannot leave them disagreeing.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Shard the index, keep a replica per shard, and rebuild from a post-store snapshot plus the log tail, so drift is repairable without a full replay.',
		},
	],
	anchors: {
		whereItRuns:
			'Elasticsearch or OpenSearch for the index, a log like Kafka for the change stream, and the post store as the write model, the shape of a social search feature.',
		explainInFive: [
			'Post search indexes a live stream of posts and searches them with filters and ranking.',
			'The post store is the write model and the search index is the read model, kept in sync by events.',
			'Each post change is published to a log, and an indexer applies the write, update, or delete to the document.',
			'The index is sharded and replicated, and it can be rebuilt by replaying the log.',
			'The hard part is dual-writing, which the log-fed index avoids.',
		],
		productionFailure:
			'An application that writes the post store and the index in one request fails between them, and the index is wrong with no way to notice until the log-fed rebuild.',
	},
};

export const newsAggregator: Design = {
	id: 'news-aggregator',
	slug: 'news-aggregator',
	title: 'Design a news aggregator',
	lede: 'Gather news from many sources, dedupe it, and rank it per reader.',
	modules: ['32', '38'],
	kind: 'product',
	domain: 'Search and discovery',
	difficulty: 'mid',
	components: ['search-index', 'stream-processor', 'distributed-log'],
	patterns: ['fan-out', 'materialized-views'],
	graph: {
		nodes: [
			{ id: 'sources', label: 'News sources', role: 'external', partition: 0, note: 'Feeds and pages' },
			{ id: 'ingest', label: 'Ingest', role: 'service', partition: 1, responsibilities: ['Pull feeds', 'Fetch new articles', 'Publish articles'] },
			{ id: 'log', label: 'Article stream', role: 'queue', partition: 2, note: 'Raw articles', design: 'distributed-log' },
			{ id: 'cluster', label: 'Story clusterer', role: 'service', partition: 3, note: 'Dedupe into stories', design: 'stream-processor' },
			{ id: 'index', label: 'Story index', role: 'store', partition: 4, note: 'Stories by topic', design: 'search-index' },
			{ id: 'reader', label: 'Reader', role: 'client', partition: 5, note: 'Browses stories' },
		],
		edges: [
			{ from: 'sources', to: 'ingest', label: 'fetch feed', kind: 'read' },
			{ from: 'ingest', to: 'log', label: 'publish article', kind: 'async' },
			{ from: 'log', to: 'cluster', label: 'consume', kind: 'async' },
			{ from: 'cluster', to: 'index', label: 'index story', kind: 'write' },
			{ from: 'reader', to: 'index', label: 'GET /v1/stories', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Ingest articles from many sources and show them, grouped so the same event from several outlets appears once.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Cluster articles into stories by text and entities, and index the stories for topic and text queries.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Hold a sliding window on the cluster so a breaking story merges as articles arrive, and absorb the spike when every source publishes at once.',
		},
	],
	anchors: {
		whereItRuns:
			'Google News and Apple News, a stream processor for the clustering, and a search index for the story corpus, over a large crawl of sources.',
		explainInFive: [
			'A news aggregator gathers articles from many sources, dedupes them into stories, and ranks them per reader.',
			'The articles arrive on a stream, and a stream processor clusters them.',
			'Dedupe is the hard part, because the same event arrives from many outlets with different headlines.',
			'Stories are indexed for topic and text queries and ranked for the reader.',
			'The hard part is the breaking story, which floods every source at once.',
		],
		productionFailure:
			'A breaking story hits every source within minutes and naive dedupe shows the same event twenty times, so the aggregator looks broken at the moment it matters.',
	},
};

export const videoStreaming: Design = {
	id: 'video-streaming',
	slug: 'video-streaming',
	title: 'Design a video streaming service',
	lede: 'Upload, transcode, store, and stream video to billions of views.',
	modules: ['38', '44'],
	kind: 'product',
	domain: 'Media and streaming',
	difficulty: 'senior',
	components: ['object-store-component', 'cdn', 'batch-engine'],
	patterns: ['fan-out', 'caching-strategies'],
	graph: {
		nodes: [
			{ id: 'uploader', label: 'Uploader', role: 'client', partition: 0, note: 'Uploads a video' },
			{ id: 'ingest', label: 'Upload service', role: 'service', partition: 1, responsibilities: ['Store the original', 'Enqueue transcode'] },
			{ id: 'media', label: 'Media store', role: 'store', partition: 2, note: 'Originals and renditions', design: 'object-store-component' },
			{ id: 'transcode', label: 'Transcoder', role: 'service', partition: 3, note: 'Renditions and segments', design: 'batch-engine' },
			{ id: 'cdn', label: 'CDN', role: 'cache', partition: 4, note: 'Serves segments', design: 'cdn' },
			{ id: 'viewer', label: 'Viewer', role: 'client', partition: 5, note: 'Plays with adaptive bitrate' },
		],
		edges: [
			{ from: 'uploader', to: 'ingest', label: 'POST /v1/videos', kind: 'write' },
			{ from: 'ingest', to: 'media', label: 'store original', kind: 'write' },
			{ from: 'ingest', to: 'transcode', label: 'enqueue job', kind: 'async' },
			{ from: 'transcode', to: 'media', label: 'write renditions', kind: 'write' },
			{ from: 'viewer', to: 'cdn', label: 'GET manifest.mpd', kind: 'read' },
			{ from: 'viewer', to: 'cdn', label: 'GET seg_042.m4s', kind: 'read' },
			{ from: 'cdn', to: 'media', label: 'fetch on miss', kind: 'read' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Store the original, transcode it into several resolutions, and serve the segments from a CDN with a manifest the player reads.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Fan the transcode out across a batch engine, one job per rendition, and cache immutable segments at the edge with a long ttl.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Pre-warm a video that is about to go viral so the first views do not all hit the origin, and let the player switch rendition on a segment boundary so a bandwidth dip lowers quality instead of stalling.',
		},
	],
	anchors: {
		whereItRuns:
			'YouTube and Netflix, an object store like S3 for the renditions, a CDN like CloudFront or Fastly for delivery, and a batch fleet for the transcode.',
		explainInFive: [
			'A video service uploads, transcodes, stores, and streams video.',
			'The original is stored, then transcoded into several resolutions and split into segments.',
			'Segments are immutable and served from a CDN, so a popular video is a cache hit.',
			'The player reads a manifest and switches rendition as the network changes.',
			'The hard part is a viral video, which edge pre-warming and caching absorb.',
		],
		productionFailure:
			'A video goes viral before its segments are warm at the edge, so the first views all hit the origin and the transcode fleet at once.',
	},
};

export const liveStreaming: Design = {
	id: 'live-streaming',
	slug: 'live-streaming',
	title: 'Design a live streaming service',
	lede: 'Ingest live video and fan it out to viewers at low latency.',
	modules: ['38', '44'],
	kind: 'product',
	domain: 'Media and streaming',
	difficulty: 'senior',
	components: ['cdn', 'message-queue'],
	patterns: ['fan-out', 'backpressure'],
	graph: {
		nodes: [
			{ id: 'caster', label: 'Broadcaster', role: 'client', partition: 0, note: 'Pushes a live stream' },
			{ id: 'ingest', label: 'Ingest', role: 'service', partition: 1, responsibilities: ['Repackage in real time', 'Rewrite the manifest'] },
			{ id: 'bus', label: 'Segment bus', role: 'queue', partition: 2, note: 'New segments', design: 'message-queue' },
			{ id: 'edge', label: 'Edge cache', role: 'cache', partition: 3, note: 'Holds the recent segments', design: 'cdn' },
			{ id: 'viewer', label: 'Viewer', role: 'client', partition: 4, note: 'Plays a few seconds behind' },
		],
		edges: [
			{ from: 'caster', to: 'ingest', label: 'RTMP / WHIP', kind: 'write' },
			{ from: 'ingest', to: 'bus', label: 'publish segment', kind: 'async' },
			{ from: 'bus', to: 'edge', label: 'push segment', kind: 'async' },
			{ from: 'viewer', to: 'edge', label: 'GET manifest.m3u8', kind: 'read' },
			{ from: 'viewer', to: 'edge', label: 'GET seg_N.m4s', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Ingest a live stream, repackage it into short segments, and serve the newest segments from the edge.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Fan one stream out through the edge so the origin serves each segment once, and rewrite the manifest every few seconds.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Keep the buffer short, drop a viewer to a lower rendition or skip segments when they fall behind, and never buffer without bound, or the delay grows until the stream is useless.',
		},
	],
	anchors: {
		whereItRuns:
			'Twitch and YouTube Live, a CDN for fan-out, HLS or LL-HLS for delivery, and a repackager at the ingest, the shape of a low-latency live platform.',
		explainInFive: [
			'A live streaming service ingests video and fans it out at low latency.',
			'The stream is repackaged in real time into short segments and a rolling manifest.',
			'Segments fan out through the edge, so one stream reaches many viewers.',
			'The player holds a short buffer and trades quality for speed.',
			'The hard part is backpressure, because a viewer who falls behind must skip or lower quality, never buffer.',
		],
		productionFailure:
			'A slow viewer buffers instead of dropping quality, so the delay grows and the viewer falls further behind until the stream is unwatchable.',
	},
};

export const fileSync: Design = {
	id: 'file-sync',
	slug: 'file-sync',
	title: 'Design a file sync service',
	lede: 'Store files and keep many devices in sync without losing edits or clobbering them.',
	modules: ['37', '44'],
	kind: 'product',
	domain: 'Storage and files',
	difficulty: 'mid',
	components: ['object-store-component', 'relational-database'],
	patterns: ['idempotency', 'partitioning'],
	graph: {
		nodes: [
			{ id: 'device', label: 'Device', role: 'client', partition: 0, note: 'Uploads blocks, polls changes' },
			{
				id: 'meta',
				label: 'Metadata service',
				role: 'service',
				partition: 1,
				responsibilities: ['Commit a version', 'Detect a conflict', 'Serve the change list'],
			},
			{ id: 'blocks', label: 'Block store', role: 'store', partition: 2, note: 'Content-addressed blocks', design: 'object-store-component' },
			{ id: 'versions', label: 'Version store', role: 'store', partition: 3, note: 'Files, versions, changes', design: 'relational-database' },
			{ id: 'model', label: 'file -> [ block_hash ] @ version', role: 'store', annotation: true, beside: 'versions' },
		],
		edges: [
			{ from: 'device', to: 'blocks', label: 'PUT block (hash)', kind: 'write' },
			{ from: 'device', to: 'meta', label: 'PUT /files/{id}', kind: 'write' },
			{ from: 'meta', to: 'versions', label: 'commit version', kind: 'write' },
			{ from: 'device', to: 'meta', label: 'GET /changes?since=', kind: 'read' },
			{ from: 'meta', to: 'device', label: 'change list', kind: 'response' },
			{ from: 'device', to: 'blocks', label: 'GET block', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Split a file into blocks, upload only the blocks the server lacks, and commit a version that lists the block hashes.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Store blocks by content hash so a small edit reuses most blocks, and keep a version chain so a concurrent edit is detected as a conflict.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Surface a conflict as a copy rather than overwriting, and check a reconnecting device against the current head so an offline edit is preserved, never merged blindly.',
		},
	],
	anchors: {
		whereItRuns:
			'Dropbox, Google Drive, and OneDrive, an object store for the blocks, and a transactional store for the version metadata, with content hashing for dedupe.',
		explainInFive: [
			'A file sync service stores files and keeps many devices in sync.',
			'Files are split into content-addressed blocks, so an edit uploads only the changed blocks.',
			'A version chain records each file state, and each commit names its parent.',
			'A concurrent edit becomes two children of one version, which is surfaced as a conflict.',
			'The hard part is the offline device that reconnects with a stale parent.',
		],
		productionFailure:
			'An offline device reconnects with a stale parent and its edit is overwritten, losing work, unless the divergent branch is preserved as a conflict copy.',
	},
};

export const rideHailing: Design = {
	id: 'ride-hailing',
	slug: 'ride-hailing',
	title: 'Design a ride-hailing service',
	lede: 'Match riders to nearby drivers and track trips in real time.',
	modules: ['38', '45'],
	kind: 'product',
	domain: 'Geo and location',
	difficulty: 'senior',
	components: ['redis', 'distributed-log', 'key-value-store-component'],
	patterns: ['partitioning', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'rider', label: 'Rider app', role: 'client', partition: 0, note: 'Requests a ride' },
			{ id: 'driver', label: 'Driver app', role: 'client', partition: 0, note: 'Reports location' },
			{ id: 'locsvc', label: 'Location service', role: 'service', partition: 1, responsibilities: ['Write position to its cell', 'Serve nearby drivers'] },
			{ id: 'index', label: 'Cell index', role: 'cache', partition: 2, note: 'Drivers by hexagon', design: 'redis' },
			{ id: 'match', label: 'Matcher', role: 'service', partition: 3, note: 'Scores and offers' },
			{ id: 'trip', label: 'Trip store', role: 'store', partition: 4, note: 'Trip state machine', design: 'key-value-store-component' },
			{ id: 'tripstream', label: 'Trip events', role: 'queue', partition: 4, note: 'Status changes', design: 'distributed-log' },
		],
		edges: [
			{ from: 'driver', to: 'locsvc', label: 'PUT /drivers/{id}/location', kind: 'write' },
			{ from: 'locsvc', to: 'index', label: 'upsert cell entry', kind: 'write' },
			{ from: 'rider', to: 'match', label: 'POST /v1/rides', kind: 'request' },
			{ from: 'match', to: 'index', label: 'nearby drivers', kind: 'read' },
			{ from: 'match', to: 'trip', label: 'create trip', kind: 'write' },
			{ from: 'trip', to: 'tripstream', label: 'publish status', kind: 'async' },
			{ from: 'match', to: 'rider', label: '201 driver + eta', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Keep drivers in a spatial index by their position, and match a rider to the nearest available driver.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Hold live positions in memory with a short ttl, because they change every few seconds, and keep the trip in a durable state machine.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Split a dense city cell finer as it fills so one shard does not melt, and treat matching and trip state as separate systems with different durability.',
		},
	],
	anchors: {
		whereItRuns:
			'Uber and Lyft, a spatial index such as H3 hexagons for live positions, Redis for the cell index, and a durable store for trip state.',
		explainInFive: [
			'A ride-hailing service matches riders to nearby drivers and tracks trips.',
			'Driver positions are a firehose, so they live in a spatial index held in memory.',
			'The matcher reads the cells around the pickup and ranks candidates.',
			'A trip is a durable state machine, because losing a trip mid-ride is a real failure.',
			'The hard part is a hot city cell and keeping positions fresh, not the matching itself.',
		],
		productionFailure:
			'A dense downtown cell puts a million drivers on one shard, so nearby lookups slow to a crawl until the cell is split finer.',
	},
};

export const proximityService: Design = {
	id: 'proximity-service',
	slug: 'proximity-service',
	title: 'Design a proximity service',
	lede: 'Find nearby places ranked by distance and relevance.',
	modules: ['32', '38'],
	kind: 'product',
	domain: 'Geo and location',
	difficulty: 'mid',
	components: ['search-index', 'key-value-store-component'],
	patterns: ['partitioning', 'caching-strategies'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Map client', role: 'client', partition: 0, note: 'Searches near a point' },
			{ id: 'svc', label: 'Proximity service', role: 'service', partition: 1, responsibilities: ['Map point to cells', 'Filter and rank candidates'] },
			{ id: 'index', label: 'Place index', role: 'store', partition: 2, note: 'Places by cell and attributes', design: 'search-index' },
			{ id: 'cells', label: 'Cell map', role: 'store', partition: 3, note: 'Point to cell', design: 'key-value-store-component' },
			{ id: 'model', label: 'cell -> [ place ]', role: 'store', annotation: true, beside: 'index', note: 'cells subdivide as they fill' },
		],
		edges: [
			{ from: 'client', to: 'svc', label: 'GET /v1/places?near=', kind: 'request' },
			{ from: 'svc', to: 'cells', label: 'point to cell', kind: 'read' },
			{ from: 'svc', to: 'index', label: 'range + filter', kind: 'read' },
			{ from: 'index', to: 'svc', label: 'candidates', kind: 'response' },
			{ from: 'svc', to: 'client', label: 'ranked places', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Index places by location and answer a radius query by reading the cells around the point, ranked by distance and relevance.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Choose a cell scheme, such as a grid or a quadtree, so a radius query reads a bounded number of cells, and shard the cells.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Subdivide a cell as it fills so a dense area does not make one shard slow, and hold the attributes in a search index so a query is a location range plus a relevance filter.',
		},
	],
	anchors: {
		whereItRuns:
			'Yelp and Google Maps, a spatial cell scheme such as a quadtree, S2, or H3, and a search index for the attributes and ranking.',
		explainInFive: [
			'A proximity service finds nearby places ranked by distance and relevance.',
			'Places are indexed by a spatial cell, so a radius query reads a few cells.',
			'The cells are sharded, so the query fans out only to the shards in range.',
			'Ranking blends distance with relevance, because the closest place is not always the best.',
			'The hard part is density, which is handled by subdividing a cell as it fills.',
		],
		productionFailure:
			'A single dense cell holds thousands of places on one shard, so every query in a busy area is slow until the cell is subdivided.',
	},
};

export const mapsRouting: Design = {
	id: 'maps-routing',
	slug: 'maps-routing',
	title: 'Design maps routing',
	lede: 'Compute routes over a huge road graph with live traffic.',
	modules: ['32', '38'],
	kind: 'product',
	domain: 'Geo and location',
	difficulty: 'senior',
	components: ['graph-database', 'batch-engine'],
	patterns: ['partitioning', 'caching-strategies'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Map client', role: 'client', partition: 0, note: 'Asks for a route' },
			{ id: 'router', label: 'Routing service', role: 'service', partition: 1, responsibilities: ['Snap endpoints', 'Search the overlay', 'Apply traffic'] },
			{ id: 'graph', label: 'Road graph', role: 'store', partition: 2, note: 'Nodes, edges, weights', design: 'graph-database' },
			{ id: 'overlay', label: 'Route overlay', role: 'store', partition: 3, note: 'Precomputed shortcuts' },
			{ id: 'prep', label: 'Preprocess job', role: 'service', partition: 4, note: 'Rebuilds the overlay', design: 'batch-engine' },
			{ id: 'traffic', label: 'Traffic feed', role: 'external', partition: 2, note: 'Live edge weights' },
		],
		edges: [
			{ from: 'client', to: 'router', label: 'GET /v1/route', kind: 'request' },
			{ from: 'router', to: 'overlay', label: 'bidirectional search', kind: 'read' },
			{ from: 'overlay', to: 'graph', label: 'expand shortcuts', kind: 'read' },
			{ from: 'traffic', to: 'graph', label: 'update weights', kind: 'write' },
			{ from: 'prep', to: 'overlay', label: 'rebuild', kind: 'async' },
			{ from: 'router', to: 'client', label: 'path + duration', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Store the road graph and answer a shortest-path query between two points.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Preprocess the graph into an overlay of shortcuts, so a query explores thousands of nodes instead of millions.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Apply traffic as a bounded weight adjustment, rebuild the overlay on a slow cycle because shortcuts depend on the weights, and partition the graph by region so a query reads only the regions it crosses.',
		},
	],
	anchors: {
		whereItRuns:
			'Google Maps and Bing Maps, a contraction hierarchy for the overlay, and a batch job to preprocess the road graph from OpenStreetMap or a commercial feed.',
		explainInFive: [
			'Maps routing computes a route over a road graph with live traffic.',
			'A naive shortest-path search over hundreds of millions of nodes is far too slow.',
			'The graph is preprocessed into an overlay of shortcuts, so a query explores a tiny fraction of it.',
			'Traffic adjusts the edge weights, and the overlay is rebuilt on a slow cycle.',
			'The hard part is keeping the overlay valid as traffic moves.',
		],
		productionFailure:
			'Traffic shifts far enough that the precomputed shortcuts are wrong, so routes degrade until the overlay is rebuilt.',
	},
};

export const localDelivery: Design = {
	id: 'local-delivery',
	slug: 'local-delivery',
	title: 'Design a local delivery service',
	lede: 'Dispatch orders to nearby couriers and track them to the door.',
	modules: ['38', '45'],
	kind: 'product',
	domain: 'Geo and location',
	difficulty: 'mid',
	components: ['redis', 'message-queue', 'distributed-lock', 'relational-database'],
	patterns: ['partitioning', 'retry-and-backoff'],
	graph: {
		nodes: [
			{ id: 'customer', label: 'Customer', role: 'client', partition: 0, note: 'Places an order' },
			{ id: 'dispatch', label: 'Dispatcher', role: 'service', partition: 1, responsibilities: ['Find nearby couriers', 'Offer the order', 'Track state'] },
			{ id: 'index', label: 'Courier index', role: 'cache', partition: 2, note: 'Live positions by cell', design: 'redis' },
			{ id: 'courier', label: 'Courier app', role: 'client', partition: 3, note: 'Reports location, accepts' },
			{ id: 'orders', label: 'Order store', role: 'store', partition: 4, note: 'Order state machine', design: 'relational-database' },
			{ id: 'lock', label: 'Offer lock', role: 'service', partition: 2, note: 'One offer per courier', design: 'distributed-lock' },
		],
		edges: [
			{ from: 'customer', to: 'dispatch', label: 'POST /v1/orders', kind: 'request' },
			{ from: 'dispatch', to: 'index', label: 'nearby couriers', kind: 'read' },
			{ from: 'dispatch', to: 'lock', label: 'claim courier', kind: 'write' },
			{ from: 'dispatch', to: 'courier', label: 'offer', kind: 'request' },
			{ from: 'dispatch', to: 'orders', label: 'write state', kind: 'write' },
			{ from: 'courier', to: 'dispatch', label: 'accept', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Take an order, find nearby couriers, and assign one, tracking the delivery through a state machine.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Hold courier positions in a live index, and make the assignment an offer that a timeout returns to the pool.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Guard the offer with a short lock so two dispatchers cannot claim one courier, and make the order durable so a reassignment is a new assignment, not an edit.',
		},
	],
	anchors: {
		whereItRuns:
			'Gopuff and DoorDash, a spatial index for couriers, a durable order store, and a lock service to keep two dispatchers from claiming one courier.',
		explainInFive: [
			'A local delivery service dispatches orders to nearby couriers and tracks them.',
			'Courier positions are a live index, and the order is a durable state machine.',
			'Assignment is an offer the courier accepts, with a timeout that returns the order to the pool.',
			'The offer takes a short lock so two dispatchers cannot claim one courier.',
			'The hard part is the assignment race and a courier who drops out.',
		],
		productionFailure:
			'Two dispatchers offer the same courier two orders at once, and without a lock on the courier both are accepted and one delivery is stranded.',
	},
};

export const matching: Design = {
	id: 'matching',
	slug: 'matching',
	title: 'Design a matching service',
	lede: 'Recommend nearby candidates and record swipes at scale.',
	modules: ['38', '45'],
	kind: 'product',
	domain: 'Social and feeds',
	difficulty: 'mid',
	components: ['graph-database', 'redis', 'distributed-lock'],
	patterns: ['caching-strategies', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'user', label: 'User app', role: 'client', partition: 0, note: 'Browses and swipes' },
			{ id: 'svc', label: 'Matching service', role: 'service', partition: 1, responsibilities: ['Fetch candidates', 'Record a swipe', 'Detect a mutual like'] },
			{ id: 'pool', label: 'Candidate pool', role: 'store', partition: 2, note: 'Profiles by location', design: 'graph-database' },
			{ id: 'swipes', label: 'Swipe store', role: 'store', partition: 3, note: 'user, target, direction', design: 'redis' },
			{ id: 'lock', label: 'Match lock', role: 'service', partition: 4, note: 'One match per pair', design: 'distributed-lock' },
			{ id: 'model', label: '(user, target) -> like | pass', role: 'store', annotation: true, beside: 'swipes' },
		],
		edges: [
			{ from: 'user', to: 'svc', label: 'GET /v1/candidates', kind: 'request' },
			{ from: 'svc', to: 'pool', label: 'nearby profiles', kind: 'read' },
			{ from: 'svc', to: 'swipes', label: 'exclude seen', kind: 'read' },
			{ from: 'user', to: 'svc', label: 'POST /v1/swipes', kind: 'write' },
			{ from: 'svc', to: 'swipes', label: 'record swipe', kind: 'write' },
			{ from: 'svc', to: 'lock', label: 'check reverse like', kind: 'write' },
			{ from: 'svc', to: 'user', label: '201 matched?', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Show nearby candidates, record each swipe, and create a match when both sides like each other.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Cache the recent swipes per user so the exclusion set is cheap, and make the swipe write idempotent by the pair.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Guard the match with a lock on the pair so two simultaneous likes do not both miss it, and cache a hot profile so the popular user is not fetched by everyone at once.',
		},
	],
	anchors: {
		whereItRuns:
			'Tinder, a spatial candidate pool, Redis for the swipe set and hot profiles, and a lock service for the match, over a graph of who liked whom.',
		explainInFive: [
			'A matching service shows nearby candidates and records swipes.',
			'Candidates come from a spatial query, filtered by who the user already swiped.',
			'The swipe write is idempotent by the pair, so a double tap writes once.',
			'A match is created in the same write that records the second like.',
			'The hard part is a hot profile and the race between two simultaneous likes.',
		],
		productionFailure:
			'Two people like each other at the same moment and both writes miss the match, so neither gets one until a lock makes the check atomic.',
	},
};

export const ticketing: Design = {
	id: 'ticketing',
	slug: 'ticketing',
	title: 'Design a ticketing system',
	lede: 'Sell a seat to exactly one buyer under a flash crowd.',
	modules: ['38', '39'],
	kind: 'product',
	domain: 'Commerce and payments',
	difficulty: 'senior',
	components: ['relational-database', 'distributed-lock', 'redis'],
	patterns: ['idempotency', 'load-shedding'],
	graph: {
		nodes: [
			{ id: 'buyer', label: 'Buyer', role: 'client', partition: 0, note: 'Picks seats and pays' },
			{ id: 'queue', label: 'Virtual queue', role: 'service', partition: 1, responsibilities: ['Admit a bounded rate', 'Shed the excess'] },
			{ id: 'hold', label: 'Hold service', role: 'service', partition: 2, note: 'Takes a seat lease' },
			{ id: 'seats', label: 'Seat inventory', role: 'store', partition: 3, note: 'available, held, sold', design: 'relational-database' },
			{ id: 'lock', label: 'Seat lock', role: 'service', partition: 3, note: 'One holder per seat', design: 'distributed-lock' },
			{ id: 'avail', label: 'Availability cache', role: 'cache', partition: 4, note: 'Slightly stale, fine', design: 'redis' },
		],
		edges: [
			{ from: 'buyer', to: 'queue', label: 'POST /v1/events/{id}/holds', kind: 'request' },
			{ from: 'queue', to: 'hold', label: 'admitted', kind: 'request' },
			{ from: 'hold', to: 'lock', label: 'lock seats', kind: 'write' },
			{ from: 'hold', to: 'seats', label: 'mark held + expiry', kind: 'write' },
			{ from: 'buyer', to: 'avail', label: 'view seats', kind: 'read' },
			{ from: 'hold', to: 'buyer', label: 'hold_id + expires_at', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Show availability, hold a chosen seat for a buyer, and convert the hold to a sale when payment succeeds.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Make the hold a lease with an expiry so an abandoned checkout releases the seat, and take the hold atomically so two buyers cannot hold one seat.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Front the on-sale with a virtual queue that admits a bounded rate, so the seat inventory is never hit by the whole crowd at once.',
		},
	],
	anchors: {
		whereItRuns:
			'Ticketmaster and Eventbrite, a relational store for the seat state, a lock or an atomic update for the hold, and a queue to shed the flash crowd.',
		explainInFive: [
			'A ticketing system sells a seat to exactly one buyer under a flash crowd.',
			'Availability is served from a cache and may be a moment stale.',
			'A hold is a lease that reserves a seat while the buyer pays and expires if they do not.',
			'The hold is taken atomically, so two buyers cannot hold the same seat.',
			'The hard part is the flash crowd, which a virtual queue sheds.',
		],
		productionFailure:
			'Every viewer hits the seat inventory at the on-sale moment, so the store melts unless a queue admits a bounded number of buyers at a time.',
	},
};

export const onlineAuction: Design = {
	id: 'online-auction',
	slug: 'online-auction',
	title: 'Design an online auction',
	lede: 'Run time-boxed bidding with strict ordering and fairness.',
	modules: ['38', '39'],
	kind: 'product',
	domain: 'Commerce and payments',
	difficulty: 'senior',
	components: ['relational-database', 'distributed-log'],
	patterns: ['consensus', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'bidder', label: 'Bidder', role: 'client', partition: 0, note: 'Places a bid' },
			{ id: 'api', label: 'Bid service', role: 'service', partition: 1, responsibilities: ['Check the bid beats the price', 'Append in order'] },
			{ id: 'log', label: 'Auction log', role: 'queue', partition: 2, note: 'One log per auction', design: 'distributed-log' },
			{ id: 'book', label: 'Auction state', role: 'store', partition: 3, note: 'Current price, winner', design: 'relational-database' },
			{ id: 'close', label: 'Close authority', role: 'service', partition: 4, note: 'Decides the winner once' },
			{ id: 'model', label: 'bid = (bidder, amount, seq)', role: 'store', annotation: true, beside: 'log' },
		],
		edges: [
			{ from: 'bidder', to: 'api', label: 'POST /auctions/{id}/bids', kind: 'request' },
			{ from: 'api', to: 'log', label: 'append bid', kind: 'write' },
			{ from: 'log', to: 'book', label: 'fold in order', kind: 'write' },
			{ from: 'close', to: 'log', label: 'read the end', kind: 'read' },
			{ from: 'close', to: 'book', label: 'write winner', kind: 'write' },
			{ from: 'api', to: 'bidder', label: 'accepted or too low', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Accept a bid, reject one that does not beat the current price, and close the auction at the deadline with the highest bid.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Apply bids in one total order per auction, so the price is a fold over the log and the winner is the last valid bid.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Decide the close once, from one authority that reads the log end, and hold a short window for in-flight bids at the deadline so a sniping bid is not lost.',
		},
	],
	anchors: {
		whereItRuns:
			'eBay and Sotheby\u2019s online, a per-auction log for the bid order, and a single authority for the close, the shape of an ordered bidding system.',
		explainInFive: [
			'An online auction runs time-boxed bidding with strict ordering.',
			'Bids are applied in one total order per auction, so the price is a fold over the log.',
			'The winner is the last valid bid at the close, decided once.',
			'The deadline is a fixed server instant, and the close waits a moment for in-flight bids.',
			'The hard part is one agreed order and one agreed close, which is consensus in miniature.',
		],
		productionFailure:
			'A bid lands at the deadline while the close reads the log, and without a short grace window the highest bid is silently lost.',
	},
};

export const paymentSystem: Design = {
	id: 'payment-system',
	slug: 'payment-system',
	title: 'Design a payment system',
	lede: 'Move money exactly once between two ledgers, where a duplicate is a loss and a retry is normal.',
	modules: ['38', '39'],
	kind: 'product',
	domain: 'Commerce and payments',
	difficulty: 'senior',
	components: ['relational-database', 'distributed-log'],
	patterns: ['idempotency', 'exactly-once', 'transactional-outbox'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Sends a payment' },
			{ id: 'api', label: 'Payment API', role: 'service', partition: 1, responsibilities: ['Check the idempotency key', 'Write the ledger transaction'] },
			{ id: 'ledger', label: 'Ledger', role: 'store', partition: 2, note: 'Double-entry, append-only', design: 'relational-database' },
			{ id: 'outbox', label: 'Outbox', role: 'store', partition: 3, note: 'Event in the same transaction', design: 'relational-database' },
			{ id: 'bus', label: 'Event stream', role: 'queue', partition: 4, note: 'Downstream reactions', design: 'distributed-log' },
			{ id: 'bank', label: 'Bank rail', role: 'external', partition: 5, note: 'External, retryable' },
		],
		edges: [
			{ from: 'client', to: 'api', label: 'POST /v1/payments', kind: 'request' },
			{ from: 'api', to: 'ledger', label: 'INSERT debit + credit', kind: 'write' },
			{ from: 'api', to: 'outbox', label: 'INSERT event', kind: 'write' },
			{ from: 'outbox', to: 'bus', label: 'relay publish', kind: 'async' },
			{ from: 'api', to: 'bank', label: 'settle', kind: 'request' },
			{ from: 'api', to: 'client', label: '201 succeeded', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Record a debit and a credit as one transaction, keyed by an idempotency key so a retry does not move money twice.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Write to a double-entry ledger where every movement has two sides, and publish the event from an outbox in the same transaction.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Reconcile continuously, treat every external call as retryable, and make the ledger append-only so a correction is a new entry, never an edit.',
		},
	],
	anchors: {
		whereItRuns:
			'Stripe and Adyen use idempotency keys and a double-entry ledger; PostgreSQL or CockroachDB holds the rows and Kafka carries the events.',
		explainInFive: [
			'A payment moves money from one account to another and must happen exactly once.',
			'Every request carries an idempotency key so a retry is recognised and not applied twice.',
			'A double-entry ledger records every movement as two sides that balance, so the books cannot drift.',
			'The state change and the event go in one local transaction through an outbox, so neither is lost.',
			'The hard part is exactly-once across an unreliable external network, not the arithmetic.',
		],
		productionFailure:
			'A network timeout on a charge leaves the caller unsure whether it applied, and a naive retry double-charges the customer.',
	},
};

export const stockExchange: Design = {
	id: 'stock-exchange',
	slug: 'stock-exchange',
	title: 'Design a stock exchange',
	lede: 'Match orders and settle trades with strict ordering.',
	modules: ['38', '39'],
	kind: 'product',
	domain: 'Commerce and payments',
	difficulty: 'senior',
	components: ['distributed-log', 'relational-database'],
	patterns: ['consensus', 'partitioning'],
	graph: {
		nodes: [
			{ id: 'broker', label: 'Broker', role: 'client', partition: 0, note: 'Submits orders' },
			{ id: 'gateway', label: 'Order gateway', role: 'service', partition: 1, responsibilities: ['Validate', 'Stamp a sequence number'] },
			{ id: 'seq', label: 'Sequencer', role: 'service', partition: 2, note: 'One total order' },
			{ id: 'log', label: 'Event log', role: 'queue', partition: 3, note: 'Orders and trades', design: 'distributed-log' },
			{ id: 'engine', label: 'Matching engine', role: 'service', partition: 4, note: 'Single-threaded, deterministic' },
			{ id: 'book', label: 'Order book', role: 'store', partition: 5, note: 'Per symbol', design: 'relational-database' },
		],
		edges: [
			{ from: 'broker', to: 'gateway', label: 'new_order(symbol, side, price, qty)', kind: 'request' },
			{ from: 'gateway', to: 'seq', label: 'sequence the order', kind: 'request' },
			{ from: 'seq', to: 'log', label: 'append in order', kind: 'write' },
			{ from: 'log', to: 'engine', label: 'apply in order', kind: 'async' },
			{ from: 'engine', to: 'book', label: 'update book', kind: 'write' },
			{ from: 'engine', to: 'broker', label: 'trade fill', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Accept buy and sell orders per symbol, match them by price and then time, and publish the trades.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Put orders in one total order through a sequencer and a log, and apply them in a single-threaded engine so every participant sees the same order.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Keep the engine deterministic so a restart is a replay of the log, and avoid any wall-clock read or hash iteration order that would make two replays diverge.',
		},
	],
	anchors: {
		whereItRuns:
			'Nasdaq and the LMAX architecture, a sequencer plus a log for the total order, and a single-threaded matching engine per symbol, with a hot standby replica.',
		explainInFive: [
			'A stock exchange matches buy and sell orders with strict ordering.',
			'The matching engine is single-threaded and deterministic, so the same log gives the same book.',
			'Orders are sequenced and written to a log, which is the source of truth.',
			'A restart replays the log, so recovery is exact.',
			'The hard part is determinism, because one non-deterministic step makes two replays diverge.',
		],
		productionFailure:
			'A non-deterministic step inside the engine, such as a wall-clock read, makes two replays diverge, so the order book is wrong after a restart.',
	},
};

export const flashSale: Design = {
	id: 'flash-sale',
	slug: 'flash-sale',
	title: 'Design a flash sale',
	lede: 'Sell limited stock to a stampede without overselling.',
	modules: ['38', '39'],
	kind: 'product',
	domain: 'Commerce and payments',
	difficulty: 'senior',
	components: ['redis', 'relational-database'],
	patterns: ['load-shedding', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'buyer', label: 'Buyer', role: 'client', partition: 0, note: 'Clicks at the on-sale moment' },
			{ id: 'gate', label: 'Sale gate', role: 'service', partition: 1, responsibilities: ['Admit the crowd', 'Return sold out fast', 'Shed the excess'] },
			{ id: 'stock', label: 'Stock counter', role: 'cache', partition: 2, note: 'Check-and-decrement and create the claim in one atomic step', design: 'redis' },
			{ id: 'orders', label: 'Order store', role: 'store', partition: 3, note: 'Winners only', design: 'relational-database' },
			{ id: 'model', label: 'sale -> remaining stock', role: 'store', annotation: true, beside: 'stock', note: 'the claim carries an expiry' },
		],
		edges: [
			{ from: 'buyer', to: 'gate', label: 'POST /sales/{id}/reserve', kind: 'request' },
			{ from: 'gate', to: 'stock', label: 'claim unit (atomic)', kind: 'write' },
			{ from: 'stock', to: 'gate', label: 'unit or sold out', kind: 'response' },
			{ from: 'gate', to: 'orders', label: 'record claim', kind: 'write' },
			{ from: 'gate', to: 'buyer', label: '200 reservation or 409', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Sell a fixed quantity by decrementing a stock count for each winner, and refuse the rest with a fast sold-out answer.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Keep the stock count in memory and decrement it atomically, so the crowd never touches the database for the decision.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Make the reservation a lease that expires, shed load at the front so a losing crowd never reaches checkout, and let the database see only the winners.',
		},
	],
	anchors: {
		whereItRuns:
			'Alibaba and JD.com sale events, Redis for the atomic stock decrement, and a database that only ever sees the winning orders.',
		explainInFive: [
			'A flash sale sells limited stock to a crowd far larger than the stock.',
			'The decisive step is an atomic decrement of an in-memory stock count.',
			'Most requests get a fast sold out, so the database is never hit by the crowd.',
			'A reservation is a lease that expires, so an abandoned checkout returns the unit.',
			'The hard part is the stampede, which is shed at the front.',
		],
		productionFailure:
			'Every request reaches the inventory and the store melts, so the sale fails for the whole crowd instead of cleanly refusing the losers.',
	},
};

export const storefront: Design = {
	id: 'storefront',
	slug: 'storefront',
	title: 'Design an e-commerce storefront',
	lede: 'Serve a catalog, a cart, and a checkout at scale.',
	modules: ['37', '38', '46'],
	kind: 'product',
	domain: 'Commerce and payments',
	difficulty: 'mid',
	components: ['search-index', 'cdn', 'key-value-store-component', 'relational-database'],
	patterns: ['caching-strategies', 'read-replicas'],
	graph: {
		nodes: [
			{ id: 'shopper', label: 'Shopper', role: 'client', partition: 0, note: 'Browses and checks out' },
			{ id: 'catalog', label: 'Catalog service', role: 'service', partition: 1, responsibilities: ['Serve product pages', 'Serve search'] },
			{ id: 'search', label: 'Catalog index', role: 'store', partition: 2, note: 'Products by facet', design: 'search-index' },
			{ id: 'cart', label: 'Cart store', role: 'store', partition: 2, note: 'Per-user cart', design: 'key-value-store-component' },
			{ id: 'checkout', label: 'Checkout service', role: 'service', partition: 3, note: 'Reserve, charge, order' },
			{ id: 'inventory', label: 'Inventory', role: 'store', partition: 4, note: 'Stock per sku', design: 'relational-database' },
			{ id: 'cdn', label: 'CDN', role: 'cache', partition: 3, note: 'Product images', design: 'cdn' },
		],
		edges: [
			{ from: 'shopper', to: 'catalog', label: 'GET /v1/catalog?q=', kind: 'request' },
			{ from: 'catalog', to: 'search', label: 'facet query', kind: 'read' },
			{ from: 'shopper', to: 'cart', label: 'POST /v1/cart/items', kind: 'write' },
			{ from: 'shopper', to: 'checkout', label: 'POST /v1/checkout', kind: 'request' },
			{ from: 'checkout', to: 'inventory', label: 'reserve stock', kind: 'write' },
			{ from: 'shopper', to: 'cdn', label: 'GET product.jpg', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Serve the catalog from a cache and an index, keep the cart as a small per-user record, and reserve stock at checkout.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Feed the catalog index from the catalog by events, and take payment with an idempotency key so a retry does not double-charge.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Hold the hot inventory count in memory so a sale on one product does not make a hot row, and decouple checkout from browse so a slow payment does not stall the catalog.',
		},
	],
	anchors: {
		whereItRuns:
			'Amazon and Shopify, a search index for the catalog, a CDN for the images, Redis or a key-value store for the cart, and a relational store for inventory and orders.',
		explainInFive: [
			'A storefront serves a catalog, a cart, and a checkout with different shapes.',
			'The catalog is read constantly and served from a cache and a search index.',
			'The cart is a small per-user key-value record, cheap and disposable.',
			'Checkout reserves inventory atomically and takes payment with an idempotency key.',
			'The hard part is a sale that makes one product a hot row, handled in memory.',
		],
		productionFailure:
			'A sale sends a burst to one product, and the single inventory row becomes hot, so checkout slows for everyone buying that item.',
	},
};

export const hotelBooking: Design = {
	id: 'hotel-booking',
	slug: 'hotel-booking',
	title: 'Design a hotel booking system',
	lede: 'Search availability and reserve rooms without double-booking.',
	modules: ['38', '39'],
	kind: 'product',
	domain: 'Commerce and payments',
	difficulty: 'mid',
	components: ['relational-database', 'distributed-lock'],
	patterns: ['idempotency', 'sagas'],
	graph: {
		nodes: [
			{ id: 'guest', label: 'Guest', role: 'client', partition: 0, note: 'Searches and books' },
			{ id: 'search', label: 'Search service', role: 'service', partition: 1, responsibilities: ['Read availability', 'Rank results'] },
			{ id: 'avail', label: 'Availability store', role: 'store', partition: 2, note: 'Counts per date', design: 'relational-database' },
			{ id: 'reserve', label: 'Reservation service', role: 'service', partition: 3, note: 'Locks the range' },
			{ id: 'lock', label: 'Room-type lock', role: 'service', partition: 4, note: 'One holder per room type, so overlapping ranges serialize', design: 'distributed-lock' },
			{ id: 'model', label: 'room_type -> room[date]', role: 'store', annotation: true, beside: 'avail', note: 'a room must be free for the whole stay' },
		],
		edges: [
			{ from: 'guest', to: 'search', label: 'GET /v1/hotels?from=&to=', kind: 'request' },
			{ from: 'search', to: 'avail', label: 'read counts', kind: 'read' },
			{ from: 'guest', to: 'reserve', label: 'POST /v1/reservations', kind: 'request' },
			{ from: 'reserve', to: 'lock', label: 'lock the room type', kind: 'write' },
			{ from: 'reserve', to: 'avail', label: 'decrement nights', kind: 'write' },
			{ from: 'reserve', to: 'guest', label: '201 reservation', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Search availability for a date range and reserve a room type, decrementing each night so no two guests get the last room.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Lock the whole range atomically when reserving, and make the reservation a lease that expires so an abandoned checkout frees the nights.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Run a booking that spans a hotel and a flight as a saga with a compensating cancel, because it cannot be one transaction across services.',
		},
	],
	anchors: {
		whereItRuns:
			'Booking.com and Expedia, a calendar of counts per room type and date, a lock or atomic update for the range, and a saga for multi-part bookings.',
		explainInFive: [
			'A hotel booking system searches availability and reserves rooms without double-booking.',
			'Availability is a calendar of counts per room type per date, served from a cache.',
			'A reservation locks the whole range and decrements each night, so overlapping bookings cannot both succeed.',
			'The reservation is a lease that expires, so an abandoned checkout frees the nights.',
			'The hard part is a booking that spans several services, which runs as a saga.',
		],
		productionFailure:
			'Two guests book the last room for overlapping nights at the same moment, and without an atomic lock on the whole range both reservations succeed.',
	},
};

export const digitalWallet: Design = {
	id: 'digital-wallet',
	slug: 'digital-wallet',
	title: 'Design a digital wallet',
	lede: 'Hold balances and move money between accounts and to banks.',
	modules: ['38', '39'],
	kind: 'product',
	domain: 'Commerce and payments',
	difficulty: 'mid',
	components: ['relational-database', 'distributed-log', 'redis'],
	patterns: ['idempotency', 'exactly-once', 'sagas'],
	graph: {
		nodes: [
			{ id: 'user', label: 'User', role: 'client', partition: 0, note: 'Tops up and sends' },
			{ id: 'api', label: 'Wallet API', role: 'service', partition: 1, responsibilities: ['Store the key and outcome in the ledger transaction', 'Append ledger entries'] },
			{ id: 'ledger', label: 'Ledger', role: 'store', partition: 2, note: 'Append-only entries', design: 'relational-database' },
			{ id: 'balance', label: 'Balance cache', role: 'cache', partition: 3, note: 'Derived sum, refreshed', design: 'redis' },
			{ id: 'events', label: 'Movement stream', role: 'queue', partition: 4, note: 'For downstream', design: 'distributed-log' },
			{ id: 'bank', label: 'Bank link', role: 'external', partition: 5, note: 'Settles on its own schedule' },
		],
		edges: [
			{ from: 'user', to: 'api', label: 'POST /v1/transfers', kind: 'request' },
			{ from: 'api', to: 'ledger', label: 'append debit + credit', kind: 'write' },
			{ from: 'api', to: 'balance', label: 'update cached sum', kind: 'write' },
			{ from: 'api', to: 'events', label: 'publish movement', kind: 'async' },
			{ from: 'api', to: 'bank', label: 'top up / withdraw', kind: 'request' },
			{ from: 'user', to: 'api', label: 'GET /balance', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Hold a balance per user, record every movement as a ledger entry, and derive the balance from the entries.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Make each movement exactly-once with an idempotency key, and cache the balance as a derived view rebuilt from the ledger when in doubt.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Run a top-up or withdrawal to a bank as a saga with compensating entries, because the bank settles on its own schedule and can reverse a transfer.',
		},
	],
	anchors: {
		whereItRuns:
			'PayPal and Cash App, a double-entry ledger in a relational store, a balance cache for reads, and a saga against the bank rail.',
		explainInFive: [
			'A digital wallet holds balances and moves money between accounts and to banks.',
			'The ledger is the truth and the balance is a derived view, cached for reads.',
			'Every movement is a balanced pair of entries, appended and never edited.',
			'Movements are exactly-once by an idempotency key stored with the outcome.',
			'The hard part is the bank, which settles on its own schedule and can reverse a transfer.',
		],
		productionFailure:
			'The bank reverses a transfer after settlement, and without a saga with compensating entries the wallet balance drifts from the truth.',
	},
};

export const priceTracking: Design = {
	id: 'price-tracking',
	slug: 'price-tracking',
	title: 'Design a price tracker',
	lede: 'Watch many product pages and alert users on price drops.',
	modules: ['32', '38'],
	kind: 'product',
	domain: 'Analytics and metrics',
	difficulty: 'mid',
	components: ['object-store-component', 'message-queue'],
	patterns: ['partitioning', 'caching-strategies'],
	graph: {
		nodes: [
			{ id: 'sites', label: 'Retailer pages', role: 'external', partition: 0, note: 'Tracked product pages' },
			{ id: 'scheduler', label: 'Fetch scheduler', role: 'service', partition: 1, responsibilities: ['Rate limit per retailer', 'Schedule re-checks'] },
			{ id: 'fetcher', label: 'Fetcher fleet', role: 'service', partition: 2, note: 'Pulls pages politely' },
			{ id: 'raw', label: 'Page store', role: 'store', partition: 3, note: 'Fetched html', design: 'object-store-component' },
			{ id: 'compare', label: 'Price comparator', role: 'service', partition: 4, note: 'Extract, compare, alert' },
			{ id: 'alerts', label: 'Alert queue', role: 'queue', partition: 5, note: 'Per watcher', design: 'message-queue' },
		],
		edges: [
			{ from: 'scheduler', to: 'fetcher', label: 'next url', kind: 'request' },
			{ from: 'fetcher', to: 'sites', label: 'GET page', kind: 'read' },
			{ from: 'fetcher', to: 'raw', label: 'store html', kind: 'write' },
			{ from: 'raw', to: 'compare', label: 'parse price', kind: 'read' },
			{ from: 'compare', to: 'alerts', label: 'enqueue drop', kind: 'async' },
			{ from: 'alerts', to: 'scheduler', label: 'notify watchers', kind: 'async' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Fetch a tracked page on a schedule, extract the price, and alert the watchers when it drops.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Partition urls by retailer so one store is fetched under its own rate limit, and keep the price history append-only.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Alarm on extraction failures rather than swallowing them, back off when a fetcher is blocked, and dedupe alerts by product and watcher so a flapping price does not spam.',
		},
	],
	anchors: {
		whereItRuns:
			'camelcamelcamel and Keepa, a polite crawl partitioned by retailer, an object store for the fetched pages, and a queue for the alerts.',
		explainInFive: [
			'A price tracker watches product pages and alerts users on price drops.',
			'It fetches each page on a schedule, under a per-retailer rate limit.',
			'The price is extracted, compared to the last value, and a drop fans out an alert.',
			'The price history is append-only, so a chart can be drawn.',
			'The hard part is a page whose layout changes or a fetcher that is blocked, which silently stops the drops.',
		],
		productionFailure:
			'A retailer changes its page layout, the extractor returns no price, and the tracker silently misses every drop until extraction failures are alarmed.',
	},
};

export const metricsPipeline: Design = {
	id: 'metrics-pipeline',
	slug: 'metrics-pipeline',
	title: 'Design a metrics monitoring system',
	lede: 'Ingest millions of samples a second, keep the recent ones hot, and alert on them.',
	modules: ['38', '41', '49'],
	kind: 'product',
	domain: 'Analytics and metrics',
	difficulty: 'mid',
	components: ['distributed-log', 'time-series-database', 'stream-processor'],
	patterns: ['partitioning', 'caching-strategies'],
	graph: {
		nodes: [
			{ id: 'host', label: 'Host agent', role: 'client', partition: 0, note: 'Pushes samples' },
			{ id: 'ingest', label: 'Ingest service', role: 'service', partition: 1, responsibilities: ['Validate the series', 'Bound cardinality'] },
			{ id: 'log', label: 'Sample stream', role: 'queue', partition: 2, note: 'Partitioned by series', design: 'distributed-log' },
			{ id: 'rollup', label: 'Rollup worker', role: 'service', partition: 3, note: 'Downsamples old data', design: 'stream-processor' },
			{ id: 'tsdb', label: 'Time-series store', role: 'store', partition: 4, note: 'Chunks by series and time', design: 'time-series-database' },
			{ id: 'model', label: 'series -> [ chunk ]', role: 'store', annotation: true, beside: 'tsdb', note: 'rollups for older windows' },
		],
		edges: [
			{ from: 'host', to: 'ingest', label: 'POST /api/v1/write', kind: 'write' },
			{ from: 'ingest', to: 'log', label: 'append sample', kind: 'write' },
			{ from: 'log', to: 'rollup', label: 'consume', kind: 'async' },
			{ from: 'rollup', to: 'tsdb', label: 'write chunks', kind: 'write' },
			{ from: 'host', to: 'ingest', label: 'query p99', kind: 'read' },
			{ from: 'ingest', to: 'tsdb', label: 'range scan', kind: 'read' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Ingest samples, store them by time and series, and answer range queries and rollups over them.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Partition by series and time, keep the recent window hot, and downsample older data into coarser rollups.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Bound cardinality at ingest, cap series per tenant, and never let a query scan all history or the tail latency will take the dashboard down.',
		},
	],
	anchors: {
		whereItRuns:
			'Prometheus and InfluxDB for the recent window, ClickHouse or BigQuery for the history, Kafka plus Flink for the stream, the shape of Datadog and Grafana Cloud.',
		explainInFive: [
			'A metrics pipeline takes millions of timestamped samples a second and answers queries over them.',
			'It keeps a recent window hot and downsamples older data into rollups to keep queries cheap.',
			'Partitioning by series and time spreads the write and bounds each query to a slice.',
			'High-cardinality labels are the cost driver, so cardinality is bounded at ingest.',
			'The hard part is the write rate and the query fan-out, not the storage size.',
		],
		productionFailure:
			'A label with unbounded values explodes the series count and the index, so the ingest falls behind and the dashboard goes stale.',
	},
};

export const adClickAggregator: Design = {
	id: 'ad-click-aggregator',
	slug: 'ad-click-aggregator',
	title: 'Design an ad click aggregator',
	lede: 'Count and bill billions of ad clicks in near real time.',
	modules: ['38', '41', '49'],
	kind: 'product',
	domain: 'Analytics and metrics',
	difficulty: 'mid',
	components: ['distributed-log', 'stream-processor', 'olap-warehouse', 'object-store-component'],
	patterns: ['exactly-once', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'ad', label: 'Ad server', role: 'client', partition: 0, note: 'Emits a click' },
			{ id: 'collector', label: 'Collector', role: 'service', partition: 1, responsibilities: ['Dedupe by the client event id', 'Append to the stream'] },
			{ id: 'log', label: 'Click stream', role: 'queue', partition: 2, note: 'Keyed by ad id and bucket', design: 'distributed-log' },
			{ id: 'count', label: 'Window counter', role: 'service', partition: 3, note: 'Dedupe by event id', design: 'stream-processor' },
			{ id: 'wh', label: 'Reporting store', role: 'store', partition: 4, note: 'Counts per window', design: 'olap-warehouse' },
			{ id: 'raw', label: 'Raw event archive', role: 'store', partition: 4, note: 'Replayable truth', design: 'object-store-component' },
		],
		edges: [
			{ from: 'ad', to: 'collector', label: 'POST /v1/clicks', kind: 'write' },
			{ from: 'collector', to: 'log', label: 'append click', kind: 'write' },
			{ from: 'log', to: 'count', label: 'consume', kind: 'async' },
			{ from: 'count', to: 'wh', label: 'write counts', kind: 'write' },
			{ from: 'log', to: 'raw', label: 'archive', kind: 'async' },
			{ from: 'ad', to: 'wh', label: 'GET /v1/report', kind: 'read' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Count clicks per ad per window and report the totals, keeping the raw events so a count can be recomputed.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Dedupe by event id so a retry does not bill twice, and hold a grace period so a late click updates its window.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Key the stream to spread a skewed ad, set the watermark that finalises a window generously, and settle the bill only after the window closes.',
		},
	],
	anchors: {
		whereItRuns:
			'A log like Kafka for the click stream, Flink for the windowed counts, and a columnar store like ClickHouse or BigQuery for reporting, the shape of an ad platform.',
		explainInFive: [
			'An ad click aggregator counts clicks per ad and bills from the totals.',
			'The raw click stream is the truth, and the counts are a derived view.',
			'Clicks carry an event id, and the counter dedupes by it, so a retry does not bill twice.',
			'Late clicks are handled with a grace period and a watermark that decides when a window is final.',
			'The hard part is exact, reproducible counts at stream scale, not the counting itself.',
		],
		productionFailure:
			'A skewed ad takes most of the clicks on one partition, so the count lags and the bill is late unless the stream is keyed to spread hot ads.',
	},
};

export const topK: Design = {
	id: 'top-k',
	slug: 'top-k',
	title: 'Design a top-K heavy hitters service',
	lede: 'Find the most frequent items in a huge stream.',
	modules: ['38', '41'],
	kind: 'product',
	domain: 'Analytics and metrics',
	difficulty: 'mid',
	components: ['stream-processor', 'distributed-log'],
	patterns: ['partitioning', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'events', label: 'Event source', role: 'client', partition: 0, note: 'Emits items' },
			{ id: 'shard', label: 'Stream shards', role: 'service', partition: 1, responsibilities: ['Partition by item', 'Update a local sketch'] },
			{ id: 'log', label: 'Event stream', role: 'queue', partition: 2, note: 'Partitioned', design: 'distributed-log' },
			{ id: 'sketch', label: 'Local sketches', role: 'store', partition: 3, note: 'Count-min per shard', design: 'stream-processor' },
			{ id: 'merge', label: 'Merge + extract', role: 'service', partition: 4, note: 'Combine sketches, take top-K' },
			{ id: 'model', label: 'sketch -> top-K list', role: 'store', annotation: true, beside: 'merge' },
		],
		edges: [
			{ from: 'events', to: 'log', label: 'POST /v1/events', kind: 'write' },
			{ from: 'log', to: 'shard', label: 'consume', kind: 'async' },
			{ from: 'shard', to: 'sketch', label: 'update count', kind: 'write' },
			{ from: 'sketch', to: 'merge', label: 'merge sketches', kind: 'read' },
			{ from: 'merge', to: 'events', label: 'GET /v1/topk', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Estimate the most frequent items with a bounded-memory sketch, and merge the per-shard counts into one list.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Use a count-min sketch with a candidate list, so memory is fixed no matter how many distinct items appear.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Size the sketch so a hash collision does not inflate a rare item into the top-K, and run a second exact pass over the small candidate set where an exact count is needed.',
		},
	],
	anchors: {
		whereItRuns:
			'A stream processor like Flink or Kafka Streams, with count-min sketches merged across partitions, the shape of a trending or most-viewed feature.',
		explainInFive: [
			'A top-K service finds the most frequent items in a stream too large to store.',
			'It keeps an approximate count per item in a bounded-memory sketch.',
			'Each shard holds a local sketch, and the sketches merge into a global view.',
			'The top-K are extracted from the merged sketch, with a small error and high probability.',
			'The hard part is the memory bound and a hash collision that inflates a rare item, not the counting.',
		],
		productionFailure:
			'A sketch that is too small lets a hash collision push a rare item into the top-K, so the reported list is wrong at exactly the place users look.',
	},
};

export const analyticsPipeline: Design = {
	id: 'analytics-pipeline',
	slug: 'analytics-pipeline',
	title: 'Design an analytics pipeline and warehouse',
	lede: 'Ingest events and answer analytical queries over all history.',
	modules: ['38', '46', '49'],
	kind: 'product',
	domain: 'Analytics and metrics',
	difficulty: 'senior',
	components: ['batch-engine', 'olap-warehouse', 'change-data-capture', 'object-store-component'],
	patterns: ['partitioning', 'cqrs'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Emits events and changes' },
			{ id: 'ingest', label: 'Ingest', role: 'service', partition: 1, responsibilities: ['Land raw events', 'Capture database changes'] },
			{ id: 'cdc', label: 'Change capture', role: 'service', partition: 2, note: 'Reads the write-ahead log', design: 'change-data-capture' },
			{ id: 'land', label: 'Landing zone', role: 'store', partition: 3, note: 'Raw files', design: 'object-store-component' },
			{ id: 'build', label: 'Model builder', role: 'service', partition: 4, note: 'Batch transforms', design: 'batch-engine' },
			{ id: 'wh', label: 'Warehouse', role: 'store', partition: 5, note: 'Columnar, partitioned', design: 'olap-warehouse' },
		],
		edges: [
			{ from: 'app', to: 'ingest', label: 'event stream', kind: 'async' },
			{ from: 'app', to: 'cdc', label: 'database change', kind: 'async' },
			{ from: 'ingest', to: 'land', label: 'write raw files', kind: 'write' },
			{ from: 'cdc', to: 'land', label: 'write change events', kind: 'write' },
			{ from: 'land', to: 'build', label: 'read files', kind: 'read' },
			{ from: 'build', to: 'wh', label: 'write tables', kind: 'write' },
			{ from: 'app', to: 'wh', label: 'SELECT ... GROUP BY', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Land raw events durably, build a modeled table, and answer aggregations over a date range from it.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Store the model in a columnar warehouse partitioned by date, so a query reads only the columns and partitions it needs.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Keep the raw events as the source of truth so a model change is a replay, capture database changes from the log rather than dual-writing, and add a streaming layer only for the tables that must be fresh.',
		},
	],
	anchors: {
		whereItRuns:
			'Snowflake, BigQuery, Redshift, and ClickHouse for the warehouse; Spark and Flink for the transforms; Debezium for change capture; S3 for the landing zone.',
		explainInFive: [
			'An analytics pipeline lands a firehose of events and answers queries over all history.',
			'Raw events are the source of truth, and the modeled tables are derived from them.',
			'The warehouse is columnar and partitioned, so a wide scan reads only what the query needs.',
			'Database changes are captured from the write-ahead log, not dual-written by the application.',
			'The hard part is schema drift and rebuilds, which the landing zone and replay handle.',
		],
		productionFailure:
			'A schema change breaks the model build, and without the raw events kept, the data is lost; the landing zone makes the fix a replay instead.',
	},
};

export const jobScheduler: Design = {
	id: 'job-scheduler',
	slug: 'job-scheduler',
	title: 'Design a job scheduler',
	lede: 'Run millions of jobs on time with at-least-once execution.',
	modules: ['38', '41'],
	kind: 'product',
	domain: 'Scheduling and jobs',
	difficulty: 'senior',
	components: ['scheduler', 'distributed-lock', 'message-queue', 'relational-database'],
	patterns: ['leader-election', 'idempotency', 'dead-letter-queue'],
	graph: {
		nodes: [
			{ id: 'defs', label: 'Job definitions', role: 'client', partition: 0, note: 'Schedules and payloads' },
			{ id: 'timer', label: 'Timer fleet', role: 'service', partition: 1, responsibilities: ['Own a slice of the schedule', 'Fire a run once'] },
			{ id: 'lock', label: 'Run lock', role: 'service', partition: 2, note: 'One owner per firing', design: 'distributed-lock' },
			{ id: 'dispatch', label: 'Dispatch queue', role: 'queue', partition: 3, note: 'Pending runs', design: 'message-queue' },
			{ id: 'workers', label: 'Worker pool', role: 'service', partition: 4, note: 'Execute and report', design: 'scheduler' },
			{ id: 'runs', label: 'Run store', role: 'store', partition: 5, note: 'Run state and heartbeat', design: 'relational-database' },
		],
		edges: [
			{ from: 'defs', to: 'timer', label: 'register schedule', kind: 'write' },
			{ from: 'timer', to: 'lock', label: 'claim the firing', kind: 'write' },
			{ from: 'timer', to: 'runs', label: 'create run record', kind: 'write' },
			{ from: 'runs', to: 'dispatch', label: 'dispatch pending runs', kind: 'async' },
			{ from: 'dispatch', to: 'workers', label: 'deliver run', kind: 'async' },
			{ from: 'workers', to: 'runs', label: 'report result', kind: 'write' },
			{ from: 'runs', to: 'timer', label: 'retry dead run', kind: 'async' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Run a job at its scheduled time, place it on a worker, and track it to completion.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Shard the timer so no one node holds every job, and own each firing through a lock with a lease, so the schedule fires once and a retried run is made idempotent.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Spread a common-time stampede with jitter, detect a dead worker by a missed heartbeat and retry, and send a job that keeps failing to a dead-letter queue.',
		},
	],
	anchors: {
		whereItRuns:
			'Kubernetes CronJobs and Airflow, Temporal and Cloudflare Workflows for durable runs, and a coordination service like etcd or ZooKeeper for the firing lock.',
		explainInFive: [
			'A job scheduler runs millions of jobs on time with at-least-once execution.',
			'The timer is sharded, so no single node holds every job.',
			'Each firing is owned by one node through a lease, so the schedule fires once; the run is at-least-once, so a job is written to be idempotent.',
			'A run is a durable record, so a dead worker is detected and the run is retried.',
			'The hard part is the common-time stampede, which jitter and a queue absorb.',
		],
		productionFailure:
			'Millions of jobs scheduled for midnight fire at once and the workers are swamped, so most runs are late unless the firings are spread with jitter.',
	},
};

export const collaborativeEditing: Design = {
	id: 'collaborative-editing',
	slug: 'collaborative-editing',
	title: 'Design collaborative editing',
	lede: 'Let many editors change one document at once and converge.',
	modules: ['38', '40'],
	kind: 'product',
	domain: 'Productivity and collaboration',
	difficulty: 'senior',
	components: ['relational-database', 'distributed-log'],
	patterns: ['consensus', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'editor', label: 'Editor', role: 'client', partition: 0, note: 'Types, holds a live connection' },
			{ id: 'svc', label: 'Document service', role: 'service', partition: 1, responsibilities: ['Order operations', 'Broadcast to peers'] },
			{ id: 'doc', label: 'Document store', role: 'store', partition: 2, note: 'Operations and snapshots', design: 'relational-database' },
			{ id: 'ops', label: 'Operation stream', role: 'queue', partition: 3, note: 'Ordered edits', design: 'distributed-log' },
			{ id: 'model', label: 'document = fold(operations)', role: 'store', annotation: true, beside: 'doc' },
		],
		edges: [
			{ from: 'editor', to: 'svc', label: 'WS insert(pos, text, rev)', kind: 'request' },
			{ from: 'svc', to: 'ops', label: 'append operation', kind: 'write' },
			{ from: 'ops', to: 'doc', label: 'persist revision', kind: 'write' },
			{ from: 'svc', to: 'editor', label: 'broadcast op', kind: 'response' },
			{ from: 'editor', to: 'doc', label: 'resync on reconnect', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Let each editor apply an edit locally, send it to the server, and broadcast it to the others.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Transform a remote operation against the local pending ones, or make each character a CRDT, so concurrent edits converge.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Replay the missed operations on reconnect, keep presence and cursors ephemeral, and make the operations the truth so the text is derived and no keystroke is lost.',
		},
	],
	anchors: {
		whereItRuns:
			'Google Docs and Etherpad use operational transform; Figma and many editors use CRDTs; a live connection carries the operations.',
		explainInFive: [
			'Collaborative editing lets many editors change one document and converge.',
			'Edits apply locally first and are sent with the revision they were based on.',
			'A merge rule, operational transform or a CRDT, orders concurrent edits so every client agrees.',
			'The operations are the truth, and the text is derived, so a reconnect is a replay.',
			'The hard part is the offline editor that reconnects with a stale base.',
		],
		productionFailure:
			'An offline editor reconnects with a stale base, and without transforming its operations against what landed, an edit is dropped or the text diverges.',
	},
};

export const collaborativeWhiteboard: Design = {
	id: 'collaborative-whiteboard',
	slug: 'collaborative-whiteboard',
	title: 'Design a collaborative whiteboard',
	lede: 'Run a real-time multiplayer canvas with presence and conflict resolution.',
	modules: ['38', '40'],
	kind: 'product',
	domain: 'Productivity and collaboration',
	difficulty: 'senior',
	components: ['distributed-log', 'redis', 'relational-database'],
	patterns: ['consensus', 'fan-out'],
	graph: {
		nodes: [
			{ id: 'user', label: 'User', role: 'client', partition: 0, note: 'Draws and moves shapes' },
			{ id: 'board', label: 'Board service', role: 'service', partition: 1, responsibilities: ['Order changes per object', 'Broadcast to the room'] },
			{ id: 'state', label: 'Canvas state', role: 'store', partition: 2, note: 'Objects and properties', design: 'relational-database' },
			{ id: 'log', label: 'Change stream', role: 'queue', partition: 3, note: 'Object changes', design: 'distributed-log' },
			{ id: 'presence', label: 'Presence', role: 'cache', partition: 4, note: 'Cursors, selections', design: 'redis' },
		],
		edges: [
			{ from: 'user', to: 'board', label: 'WS change(obj, props, rev)', kind: 'request' },
			{ from: 'board', to: 'log', label: 'append change', kind: 'write' },
			{ from: 'log', to: 'state', label: 'apply to canvas', kind: 'write' },
			{ from: 'board', to: 'user', label: 'broadcast change', kind: 'response' },
			{ from: 'user', to: 'presence', label: 'cursor update', kind: 'write' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Let each user move shapes, broadcast the change to the room, and persist the canvas.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Make each object a small CRDT or a last-writer-wins register with a stable id, so a concurrent move resolves the same way on every client.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Keep presence on a separate, non-durable channel, order changes per object so a hot object does not stall, and send a late joiner a snapshot plus the changes since.',
		},
	],
	anchors: {
		whereItRuns:
			'Figma and Miro, a live connection per user, a CRDT or last-writer-wins model for the canvas, and an in-memory presence channel.',
		explainInFive: [
			'A collaborative whiteboard runs a real-time multiplayer canvas.',
			'Each user applies changes locally and the server broadcasts them to the room.',
			'An object resolves concurrent changes to one agreed value, often with a CRDT.',
			'Presence is a separate, high-frequency channel with no durability.',
			'The hard part is a hot object that everyone drags at once.',
		],
		productionFailure:
			'Everyone drags the same shape at once and the change stream to one object saturates, so the canvas lags for the whole room.',
	},
};

export const onlineJudge: Design = {
	id: 'online-judge',
	slug: 'online-judge',
	title: 'Design an online judge',
	lede: 'Run untrusted code safely and score it under load.',
	modules: ['35', '38'],
	kind: 'product',
	domain: 'Productivity and collaboration',
	difficulty: 'mid',
	components: ['message-queue', 'object-store-component'],
	patterns: ['bulkhead', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'user', label: 'Contestant', role: 'client', partition: 0, note: 'Submits code' },
			{ id: 'api', label: 'Submission API', role: 'service', partition: 1, responsibilities: ['Accept a submission', 'Enqueue a run'] },
			{ id: 'queue', label: 'Run queue', role: 'queue', partition: 2, note: 'Absorbs the contest burst', design: 'message-queue' },
			{ id: 'runner', label: 'Sandbox runners', role: 'service', partition: 3, note: 'One disposable box per run' },
			{ id: 'cases', label: 'Test cases', role: 'store', partition: 4, note: 'Hidden inputs and outputs', design: 'object-store-component' },
			{ id: 'results', label: 'Result store', role: 'store', partition: 4, note: 'Per-case outcome' },
		],
		edges: [
			{ from: 'user', to: 'api', label: 'POST /v1/submissions', kind: 'request' },
			{ from: 'api', to: 'queue', label: 'enqueue run', kind: 'write' },
			{ from: 'queue', to: 'runner', label: 'deliver run', kind: 'async' },
			{ from: 'runner', to: 'cases', label: 'read test case', kind: 'read' },
			{ from: 'runner', to: 'results', label: 'write outcome', kind: 'write' },
			{ from: 'user', to: 'results', label: 'GET /submissions/{id}', kind: 'read' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Accept a submission, run it against the test cases under a time and memory limit, and score it.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Run each submission in a fresh, disposable sandbox with no network and a wall-clock timeout, and queue the runs so a contest burst is absorbed.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Isolate the runners from each other and the host, because the code is untrusted, and enforce time and memory in the sandbox, not in the program.',
		},
	],
	anchors: {
		whereItRuns:
			'LeetCode and Codeforces, a queue for the burst, and a container or microVM sandbox per run, the shape of a secure code-execution platform.',
		explainInFive: [
			'An online judge runs untrusted code against test cases and scores it.',
			'Each run gets a fresh sandbox with no network, a read-only filesystem, and time and memory caps.',
			'Runs are queued, so a contest burst is absorbed by a bounded pool of runners.',
			'The runners are isolated from each other and the host, because the code is untrusted.',
			'The hard part is the escape, which the per-run isolation and the host-as-untrusted stance handle.',
		],
		productionFailure:
			'A sandbox weakness lets submitted code reach the host or another run, so one submission can read or damage the judge itself.',
	},
};

export const aiChatbot: Design = {
	id: 'ai-chatbot',
	slug: 'ai-chatbot',
	title: 'Design an AI chatbot',
	lede: 'Serve streaming model completions with conversation state and rate limits.',
	modules: ['38', '40'],
	kind: 'product',
	domain: 'AI and machine learning',
	difficulty: 'senior',
	components: ['vector-database', 'rate-limiter-component', 'observability-stack', 'relational-database'],
	patterns: ['rate-limiting', 'circuit-breaker'],
	graph: {
		nodes: [
			{ id: 'user', label: 'User', role: 'client', partition: 0, note: 'Sends a message' },
			{ id: 'api', label: 'Chat service', role: 'service', partition: 1, responsibilities: ['Rate limit', 'Assemble context', 'Stream tokens'] },
			{ id: 'limiter', label: 'Rate limiter', role: 'service', partition: 2, note: 'Per user and key', design: 'rate-limiter-component' },
			{ id: 'retrieval', label: 'Retrieval', role: 'service', partition: 2, note: 'Fetches relevant passages', design: 'vector-database' },
			{ id: 'model', label: 'Model backend', role: 'external', partition: 3, note: 'Slow, expensive, streams' },
			{ id: 'conv', label: 'Conversation store', role: 'store', partition: 4, note: 'Turns and context', design: 'relational-database' },
			{ id: 'obs', label: 'Observability', role: 'service', partition: 5, note: 'Traces and usage', design: 'observability-stack' },
		],
		edges: [
			{ from: 'user', to: 'api', label: 'WS message', kind: 'request' },
			{ from: 'api', to: 'limiter', label: 'check quota', kind: 'request' },
			{ from: 'api', to: 'retrieval', label: 'fetch context', kind: 'read' },
			{ from: 'api', to: 'model', label: 'complete(prompt)', kind: 'request' },
			{ from: 'model', to: 'user', label: 'stream tokens', kind: 'response' },
			{ from: 'api', to: 'conv', label: 'append turn', kind: 'write' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Take a message, call the model, and stream the reply token by token so the user sees progress.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Store the conversation, cap the context window, and rate limit per user and per key so one caller cannot burn the budget.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Open a circuit breaker when the model backend degrades, and retrieve over a knowledge base before the call when the answer needs sources.',
		},
	],
	anchors: {
		whereItRuns:
			'ChatGPT and Claude, a streaming proxy in front of a model API, a vector store for retrieval, and a rate limiter for cost control.',
		explainInFive: [
			'An AI chatbot serves streaming model completions with conversation state and rate limits.',
			'The model call is slow and expensive, so the reply is streamed as tokens arrive.',
			'The conversation is stored per user, and the context window is bounded.',
			'Requests are rate limited per user and per key, because one caller can burn the budget.',
			'The hard part is cost and overload, which the limit and the circuit breaker handle.',
		],
		productionFailure:
			'A user loops the chatbot and burns the token budget, or a degrading backend piles up calls, unless a rate limit and a circuit breaker sit in front.',
	},
};

export const recommendation: Design = {
	id: 'recommendation',
	slug: 'recommendation',
	title: 'Design a recommendation system',
	lede: 'Score and rank items for a user in real time.',
	modules: ['38', '49'],
	kind: 'product',
	domain: 'AI and machine learning',
	difficulty: 'senior',
	components: ['feature-store', 'vector-database', 'olap-warehouse'],
	patterns: ['caching-strategies', 'materialized-views'],
	graph: {
		nodes: [
			{ id: 'user', label: 'User', role: 'client', partition: 0, note: 'Opens a page' },
			{ id: 'svc', label: 'Ranking service', role: 'service', partition: 1, responsibilities: ['Gather candidates', 'Fetch features', 'Score'] },
			{ id: 'cand', label: 'Candidate stage', role: 'service', partition: 2, note: 'Millions to hundreds', design: 'vector-database' },
			{ id: 'features', label: 'Feature store', role: 'store', partition: 3, note: 'Same value at train and serve', design: 'feature-store' },
			{ id: 'history', label: 'Interaction history', role: 'store', partition: 4, note: 'Training data', design: 'olap-warehouse' },
			{ id: 'model', label: 'score = f(user, item, context)', role: 'store', annotation: true, beside: 'svc' },
		],
		edges: [
			{ from: 'user', to: 'svc', label: 'GET /v1/recommendations', kind: 'request' },
			{ from: 'svc', to: 'cand', label: 'candidate lookup', kind: 'read' },
			{ from: 'svc', to: 'features', label: 'fetch features', kind: 'read' },
			{ from: 'features', to: 'svc', label: 'feature vector', kind: 'response' },
			{ from: 'svc', to: 'user', label: 'ranked items', kind: 'response' },
			{ from: 'user', to: 'history', label: 'log reaction', kind: 'async' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Return a ranked list of items for a user, from a candidate set narrowed cheaply and then scored.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Gather candidates from several sources, and read the model features from a feature store so training and serving see the same value.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Add recent actions as serving-time features so the model reacts to what the user just did, and retrain on a short cycle, because a model on last week\u2019s data cannot.',
		},
	],
	anchors: {
		whereItRuns:
			'YouTube and Netflix recommendations, a vector store for candidate retrieval, a feature store for consistent features, and a warehouse for the training data.',
		explainInFive: [
			'A recommendation system scores and ranks items for a user in real time.',
			'A cheap candidate stage narrows millions of items to hundreds.',
			'An expensive ranker orders the candidates by predicted engagement.',
			'Features come from a feature store, so training and serving see the same value.',
			'The hard part is freshness, because a model on last week\u2019s data cannot react to what the user just did.',
		],
		productionFailure:
			'A feature computed one way offline and another way online makes the model wrong at serving time, and the failure is invisible until engagement drops.',
	},
};

export const onlineChess: Design = {
	id: 'online-chess',
	slug: 'online-chess',
	title: 'Design online chess',
	lede: 'Match players, enforce the rules, and keep game state consistent.',
	modules: ['38', '40'],
	kind: 'product',
	domain: 'Gaming',
	difficulty: 'mid',
	components: ['relational-database', 'redis'],
	patterns: ['idempotency', 'consistency-models'],
	graph: {
		nodes: [
			{ id: 'player', label: 'Player', role: 'client', partition: 0, note: 'Sends a move' },
			{ id: 'svc', label: 'Game service', role: 'service', partition: 1, responsibilities: ['Validate the move', 'Apply in order', 'Broadcast'] },
			{ id: 'match', label: 'Matchmaker', role: 'service', partition: 2, note: 'Pairs similar players', design: 'redis' },
			{ id: 'games', label: 'Game store', role: 'store', partition: 3, note: 'Move list per game', design: 'relational-database' },
			{ id: 'clock', label: 'Clock', role: 'store', partition: 4, note: 'Server-advanced time' },
			{ id: 'model', label: 'position = fold(moves)', role: 'store', annotation: true, beside: 'games' },
		],
		edges: [
			{ from: 'player', to: 'svc', label: 'POST /games/{id}/moves', kind: 'write' },
			{ from: 'svc', to: 'games', label: 'append move(seq)', kind: 'write' },
			{ from: 'svc', to: 'clock', label: 'advance clock', kind: 'write' },
			{ from: 'svc', to: 'player', label: 'new position + clock', kind: 'response' },
			{ from: 'player', to: 'match', label: 'POST /games', kind: 'request' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Match two players, validate each move against the rules, and apply it in one order.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Keep the server authoritative and the move list durable, so the position is derived and a reconnect is a replay.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Give each move a sequence number so a retried move is idempotent, and advance the clock on the server, because the client\u2019s clock cannot be trusted.',
		},
	],
	anchors: {
		whereItRuns:
			'Chess.com and Lichess, an authoritative server per game, a durable move list, and a matchmaker over player ratings.',
		explainInFive: [
			'Online chess matches players and keeps the game state consistent.',
			'The server is the authority: it validates each move and applies it in one order.',
			'The move list is the durable record, and the position is derived from it.',
			'Each move carries a sequence number, so a retried move is idempotent.',
			'The hard part is the duplicate or out-of-order move, and the clock, which only the server can keep.',
		],
		productionFailure:
			'A client retries after a timeout and sends the same move twice, so without a sequence number the move is applied twice and the position is wrong.',
	},
};

export const leaderboard: Design = {
	id: 'leaderboard',
	slug: 'leaderboard',
	title: 'Design a leaderboard',
	lede: 'Rank millions of players by score in real time.',
	modules: ['38', '46'],
	kind: 'product',
	domain: 'Gaming',
	difficulty: 'mid',
	components: ['redis', 'olap-warehouse'],
	patterns: ['partitioning', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'player', label: 'Player', role: 'client', partition: 0, note: 'Reports a score, views rank' },
			{ id: 'svc', label: 'Leaderboard service', role: 'service', partition: 1, responsibilities: ['Update a score', 'Read the top N', 'Read a rank'] },
			{ id: 'board', label: 'Score-ordered board', role: 'cache', partition: 2, note: 'Sorted set per board', design: 'redis' },
			{ id: 'archive', label: 'Score archive', role: 'store', partition: 3, note: 'Per-period history', design: 'olap-warehouse' },
			{ id: 'model', label: 'board -> { player: score }', role: 'store', annotation: true, beside: 'board' },
		],
		edges: [
			{ from: 'player', to: 'svc', label: 'POST /boards/{id}/scores', kind: 'write' },
			{ from: 'svc', to: 'board', label: 'ZADD score', kind: 'write' },
			{ from: 'player', to: 'svc', label: 'GET /boards/{id}/top', kind: 'read' },
			{ from: 'svc', to: 'board', label: 'range top N', kind: 'read' },
			{ from: 'board', to: 'archive', label: 'snapshot period', kind: 'async' },
			{ from: 'svc', to: 'player', label: 'ranks', kind: 'response' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Keep players in score order, so the top N is a range and a rank is an index lookup.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Use a sorted set, break ties on a stable key so the order does not jump, and replicate the board for reads.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Shard a global board and keep a merged top list at the head, so the top N does not read every shard and a hot board does not take all the writes.',
		},
	],
	anchors: {
		whereItRuns:
			'Game leaderboards on Redis sorted sets, and a columnar store for per-period history, the shape of a ranked-score feature.',
		explainInFive: [
			'A leaderboard ranks players by score in real time.',
			'A score-ordered structure makes the top N a range and a rank an index lookup.',
			'Ties are broken on a stable key, so the order does not jump between reads.',
			'A global board is sharded, with a merged top list kept at the head.',
			'The hard part is a hot board and a rank on a huge board, not the update.',
		],
		productionFailure:
			'One popular board takes all the writes, so score updates queue up and the board goes stale for everyone watching it.',
	},
};

export const multiplayerGame: Design = {
	id: 'multiplayer-game',
	slug: 'multiplayer-game',
	title: 'Design a multiplayer game server',
	lede: 'Run authoritative real-time game state for many players.',
	modules: ['38', '40'],
	kind: 'product',
	domain: 'Gaming',
	difficulty: 'senior',
	components: ['distributed-log', 'redis'],
	patterns: ['consensus', 'partitioning'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Game client', role: 'client', partition: 0, note: 'Sends inputs, predicts locally' },
			{ id: 'server', label: 'Game server', role: 'service', partition: 1, responsibilities: ['Tick the world', 'Apply inputs in order', 'Broadcast snapshots'] },
			{ id: 'state', label: 'World state', role: 'store', partition: 2, note: 'Authoritative, per match', design: 'redis' },
			{ id: 'history', label: 'Tick history', role: 'queue', partition: 3, note: 'Past states for rewind', design: 'distributed-log' },
			{ id: 'match', label: 'Match service', role: 'service', partition: 4, note: 'Places players in a match' },
		],
		edges: [
			{ from: 'client', to: 'server', label: 'input(tick, action)', kind: 'request' },
			{ from: 'server', to: 'state', label: 'apply at tick', kind: 'write' },
			{ from: 'server', to: 'history', label: 'append snapshot', kind: 'async' },
			{ from: 'server', to: 'client', label: 'snapshot(tick)', kind: 'response' },
			{ from: 'client', to: 'match', label: 'join match', kind: 'request' },
		],
	},
	levels: [
		{ rung: 'know', seniority: 'mid', text: 'Run the world at a fixed tick on the server, apply player inputs in order, and broadcast the state.' },
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Let each client predict its own movement to hide latency, and correct against the server snapshot when the two disagree.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Keep a short history of past states and rewind to the shooter\u2019s view when resolving a hit, so a laggy player is not always a miss.',
		},
	],
	anchors: {
		whereItRuns:
			'Valve and Riot game servers, a fixed-tick authoritative loop, and client-side prediction with server reconciliation, the shape of a real-time netcode design.',
		explainInFive: [
			'A multiplayer game server runs authoritative real-time state for many players.',
			'The server ticks the world at a fixed rate and applies inputs in order.',
			'Clients predict their own movement to hide latency and correct against the server.',
			'The server keeps a short history of past states and rewinds for lag compensation.',
			'The hard part is the laggy player, not the tick loop.',
		],
		productionFailure:
			'A laggy player sees the world behind and its shots miss, so without server-side rewind the game punishes the player for the network.',
	},
};

/** Every product, in taxonomy order. The barrel concatenates products, components, patterns. */
export const products: Design[] = [
	urlShortener,
	keyValueStore,
	uniqueIdGenerator,
	distributedCache,
	rateLimiter,
	webCrawler,
	distributedMessageQueue,
	objectStore,
	notificationService,
	chat,
	newsFeed,
	photoFeed,
	activityFeed,
	distributedCounter,
	autocomplete,
	search,
	postSearch,
	newsAggregator,
	videoStreaming,
	liveStreaming,
	fileSync,
	rideHailing,
	proximityService,
	mapsRouting,
	localDelivery,
	matching,
	ticketing,
	onlineAuction,
	paymentSystem,
	stockExchange,
	flashSale,
	storefront,
	hotelBooking,
	digitalWallet,
	priceTracking,
	metricsPipeline,
	adClickAggregator,
	topK,
	analyticsPipeline,
	jobScheduler,
	collaborativeEditing,
	collaborativeWhiteboard,
	onlineJudge,
	aiChatbot,
	recommendation,
	onlineChess,
	leaderboard,
	multiplayerGame,
];
