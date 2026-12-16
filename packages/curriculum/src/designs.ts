/**
 * The system designs: classic "design a system" problems, each worked through the
 * way a senior engineer would on a whiteboard, requirements first, then the API,
 * the data model, the scaling, and the failure modes, with the parts linked back
 * to the modules and the journeys. Where a journey follows a system that exists
 * and a project has you build one, a design has you reason about the shape of one
 * before any code.
 *
 * A design carries a small set of tags (kind, domain, difficulty), the parts it
 * hand-waves (components and patterns), a review ladder (levels), and the three
 * anchors every design ends on. A design that opts in with a `graph` also renders
 * on the new template, where the map is the hero; a design without one keeps the
 * older prose-only page. Nothing here renames a slug.
 */

/** The three kinds of design page. One template reads all three. */
export type DesignKind = 'product' | 'component' | 'pattern';

/** One domain per design, matching the facet rail a reader browses by. */
export type DesignDomain =
	| 'Infrastructure and platform'
	| 'Storage and files'
	| 'Media and streaming'
	| 'Social and feeds'
	| 'Messaging and realtime'
	| 'Search and discovery'
	| 'Geo and location'
	| 'Commerce and payments'
	| 'Scheduling and jobs'
	| 'Analytics and metrics'
	| 'Productivity and collaboration'
	| 'AI and machine learning'
	| 'Gaming'
	| 'Identity and security';

/** How much of the distributed toolkit a design forces you to hold. */
export type DesignDifficulty = 'entry' | 'mid' | 'senior';

/** The three rungs of a deep dive. */
export type DesignRung = 'know' | 'deeper' | 'production';

/** The seniority a rung is written for. */
export type DesignSeniority = 'mid' | 'senior' | 'staff';

/** One rung of the deep-dive ladder: what to know, go deeper, or run in production. */
export interface DesignLevel {
	rung: DesignRung;
	seniority: DesignSeniority;
	text: string;
}

/** The three anchors every design ends on. */
export interface DesignAnchors {
	/** The real systems and provider names, so the reader has heard of them. */
	whereItRuns: string;
	/** A self-test that feeds the review queue: the whole design in five sentences. */
	explainInFive: string[];
	/** The failure that actually happens in production, not the happy path. */
	productionFailure: string;
}

/** The role a node plays on the map. The role drives the shape it is drawn as. */
export type NodeRole = 'client' | 'service' | 'store' | 'cache' | 'queue' | 'external';

/** What an edge stands for on the map: the request path or the data path. */
export type DesignEdgeKind = 'request' | 'response' | 'async' | 'write' | 'read';

/**
 * One node on the design map. `role` drives the shape; `design` is the slug of the
 * component this node hand-waves, so a click drills into that component's page. An
 * annotation node is free text (a data model, a note) with no role and no shape.
 */
export interface DesignGraphNode {
	id: string;
	label: string;
	role?: NodeRole;
	/** Free text beside a node (the data model, a caveat). Drawn as an annotation. */
	annotation?: boolean;
	/** For an annotation node: the node id it sits beside, the store it describes. */
	beside?: string;
	/**
	 * The left-to-right band the node sits in, 0 leftmost. A layout hint so the
	 * flow reads one way on the map; omitted nodes fall where the edges lead.
	 */
	partition?: number;
	note?: string;
	responsibilities?: string[];
	/** The design slug this node drills into, e.g. `redis`. */
	design?: string;
}

export interface DesignGraphEdge {
	from: string;
	to: string;
	/** The interface the edge carries, e.g. `POST /urls`. Drawn on the edge. */
	label: string;
	kind: DesignEdgeKind;
}

export interface DesignGraph {
	nodes: DesignGraphNode[];
	edges: DesignGraphEdge[];
}

export interface Design {
	id: string;
	slug: string;
	title: string;
	/** One line naming the problem. */
	lede: string;
	/** Module ids the design draws on. */
	modules: string[];
	/** product, component, or pattern. Picks the template and the drill. */
	kind: DesignKind;
	domain: DesignDomain;
	difficulty: DesignDifficulty;
	/** Component slugs this design hand-waves, so a node can drill into one. */
	components: string[];
	/** Pattern slugs this design relies on. */
	patterns: string[];
	/** The deep dives as a ladder: know this, go deeper, production detail. */
	levels: DesignLevel[];
	/** The three anchors: where this runs, explain it in five, the failure. */
	anchors: DesignAnchors;
	/** The map. A design with one renders the new template; one without keeps the old page. */
	graph?: DesignGraph;
}

export const designs: Design[] = [
	{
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
				{
					id: 'client',
					label: 'API client',
					role: 'client',
					partition: 0,
					note: 'Sends requests with an API key',
				},
				{
					id: 'gateway',
					label: 'API gateway',
					role: 'service',
					partition: 1,
					responsibilities: [
						'Authenticate the caller',
						'Build the limit key',
						'Return 429 with Retry-After',
					],
				},
				{
					id: 'limiter',
					label: 'Rate limiter',
					role: 'service',
					partition: 2,
					note: 'Token bucket check on every request',
				},
				{
					id: 'store',
					label: 'Counter store',
					role: 'cache',
					partition: 3,
					note: 'One bucket per key',
					design: 'redis',
				},
				{
					id: 'orders',
					label: 'Order service',
					role: 'service',
					partition: 3,
					note: 'Runs only when the request is allowed',
				},
				{
					id: 'model',
					label: 'rl:{scope}:{identity}:{route}',
					role: 'store',
					annotation: true,
					beside: 'store',
					note: 'value: { tokens, updated_at }',
				},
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
		},
	},
	{
		id: 'news-feed',
		slug: 'news-feed',
		title: 'Design a news feed',
		lede: 'Fan a post out to millions of followers, most of whom are not online, without reading everything on read.',
		modules: ['37', '38'],
		kind: 'product',
		domain: 'Social and feeds',
		difficulty: 'mid',
		components: ['redis', 'kafka'],
		patterns: ['fan-out', 'caching-strategies'],
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Store posts once and assemble each follower timeline, choosing between push at write time and pull at read time.',
			},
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
	},
	{
		id: 'chat',
		slug: 'chat',
		title: 'Design a chat service',
		lede: 'Deliver messages in order, once, to clients that go offline and come back, over connections that drop.',
		modules: ['38', '40'],
		kind: 'product',
		domain: 'Messaging and realtime',
		difficulty: 'senior',
		components: ['kafka', 'redis'],
		patterns: ['idempotency', 'exactly-once'],
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Keep a connection per client, route a message to the recipient, and store it so an offline client can catch up.',
			},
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
	},
	{
		id: 'metrics-pipeline',
		slug: 'metrics-pipeline',
		title: 'Design a metrics pipeline',
		lede: 'Take millions of events a second, keep the recent ones hot, and answer percentiles over the rest.',
		modules: ['38', '41'],
		kind: 'product',
		domain: 'Analytics and metrics',
		difficulty: 'mid',
		components: ['kafka', 'clickhouse'],
		patterns: ['partitioning', 'caching-strategies'],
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
	},
	{
		id: 'payment-system',
		slug: 'payment-system',
		title: 'Design a payment system',
		lede: 'Move money exactly once between two ledgers, where a duplicate is a loss and a retry is normal.',
		modules: ['38', '39'],
		kind: 'product',
		domain: 'Commerce and payments',
		difficulty: 'senior',
		components: ['postgres', 'kafka'],
		patterns: ['idempotency', 'exactly-once'],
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
	},
	{
		id: 'search',
		slug: 'search',
		title: 'Design a search service',
		lede: 'Turn documents into an index, keep it fresh as they change, and rank results in milliseconds.',
		modules: ['32', '38'],
		kind: 'product',
		domain: 'Search and discovery',
		difficulty: 'senior',
		components: ['elasticsearch', 'kafka'],
		patterns: ['partitioning', 'replication'],
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Build an inverted index from terms to documents and rank the matching documents by relevance.',
			},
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
				'A search service turns a query into a ranked list of matching documents in milliseconds.',
				'It stores an inverted index from terms to documents so a query does not scan everything.',
				'The index is sharded so a query fans out to a few nodes, and replicated so a node loss is survivable.',
				'Freshness comes from indexing each change off a log, not from writing to the store and the index at once.',
				'The hard part is ranking quality and keeping the index fresh without hurting query latency.',
			],
			productionFailure:
				'A reindex or a mapping change runs against the live index and every query slows or fails, because there was no alias to swap behind.',
		},
	},
	{
		id: 'consistent-hashing',
		slug: 'consistent-hashing',
		title: 'Design consistent hashing',
		lede: 'Map a key to one server so that adding or losing a machine moves a little data, not all of it.',
		modules: ['32', '38', '46'],
		kind: 'pattern',
		domain: 'Infrastructure and platform',
		difficulty: 'mid',
		components: [],
		patterns: ['consistent-hashing', 'partitioning'],
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Hash each key and each node onto a ring and send a key to the next node clockwise.',
			},
			{
				rung: 'deeper',
				seniority: 'senior',
				text: 'Place each physical node at several points (virtual nodes) so the load spreads evenly and a node join moves only its share.',
			},
			{
				rung: 'production',
				seniority: 'staff',
				text: 'Account for skew and hot keys, and copy each key to the next few nodes so a node loss is covered before rebalancing finishes.',
			},
		],
		anchors: {
			whereItRuns:
				'Amazon DynamoDB and Cassandra partition with a ring, Redis Cluster uses hash slots, and every CDN and load balancer that pins a session uses the same idea.',
			explainInFive: [
				'Consistent hashing maps each key and each node onto a ring.',
				'A key goes to the first node clockwise from its hash, so the assignment is agreed without a table.',
				'Adding or removing a node moves only the keys between it and its neighbour, not every key.',
				'Virtual nodes spread each physical node around the ring so the load is even.',
				'The hard part is hot keys and skew, which the ring alone does not fix.',
			],
			productionFailure:
				'One extremely hot key lands on a single node and saturates it, because consistent hashing spreads keys evenly, not traffic.',
		},
	},
	{
		id: 'unique-id-generator',
		slug: 'unique-id-generator',
		title: 'Design a unique id generator',
		lede: 'Mint an id no other machine will mint, without a central round trip, and let it sort by time.',
		modules: ['32', '37', '38'],
		kind: 'product',
		domain: 'Infrastructure and platform',
		difficulty: 'mid',
		components: ['redis'],
		patterns: ['partitioning'],
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Generate ids that are unique across nodes without a central round trip, so an id is cheap and always available.',
			},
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
	},
	{
		id: 'web-crawler',
		slug: 'web-crawler',
		title: 'Design a web crawler',
		lede: 'Copy a moving web without overloading the sites or fetching the same page twice.',
		modules: ['32', '38', '40', '44'],
		kind: 'product',
		domain: 'Infrastructure and platform',
		difficulty: 'mid',
		components: ['kafka', 'object-store'],
		patterns: ['backpressure', 'idempotency'],
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Start from a seed set, fetch each page, extract its links, and add new ones to a frontier queue.',
			},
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
	},
	{
		id: 'notification-service',
		slug: 'notification-service',
		title: 'Design a notification service',
		lede: 'Fan one event out to millions over channels you do not control, without losing or doubling a delivery.',
		modules: ['38', '47', '50'],
		kind: 'product',
		domain: 'Messaging and realtime',
		difficulty: 'mid',
		components: ['kafka', 'redis'],
		patterns: ['fan-out', 'idempotency'],
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Take an event, choose the channels and the recipient, and hand each message to the provider for that channel.',
			},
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
				'Delivery is at-least-once, so every message carries an id and the receiver dedupes.',
				'Provider errors are retried with backoff, and a message that keeps failing goes to a dead-letter queue.',
				'The hard part is delivery over channels you do not control, not the fan-out.',
			],
			productionFailure:
				'A provider starts failing slowly, retries pile up with no backoff, and the queue saturates, so unrelated notifications stop flowing too.',
		},
	},
	{
		id: 'autocomplete',
		slug: 'autocomplete',
		title: 'Design autocomplete',
		lede: 'Answer a keystroke with the top completions before the user types the next key.',
		modules: ['32', '38', '46'],
		kind: 'product',
		domain: 'Search and discovery',
		difficulty: 'mid',
		components: ['redis', 'elasticsearch'],
		patterns: ['caching-strategies', 'partitioning'],
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Turn a partial prefix into the top few completions, ranked by how often people pick them.',
			},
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
	},
	{
		id: 'replication-and-partitioning',
		slug: 'replication-and-partitioning',
		title: 'Design replication and partitioning',
		lede: 'Split data across machines and copy it, without losing it or letting the copies diverge.',
		modules: ['38', '46', '50'],
		kind: 'pattern',
		domain: 'Infrastructure and platform',
		difficulty: 'senior',
		components: [],
		patterns: ['replication', 'partitioning'],
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Split data into partitions for capacity and copy each partition to replicas for durability and read throughput.',
			},
			{
				rung: 'deeper',
				seniority: 'senior',
				text: 'Choose a leader per partition, replicate its writes, and accept replication lag as the price of read scaling.',
			},
			{
				rung: 'production',
				seniority: 'staff',
				text: 'Handle a leader loss without split brain, route reads by staleness budget, and rebalance partitions without moving the whole dataset at once.',
			},
		],
		anchors: {
			whereItRuns:
				'PostgreSQL streaming replicas, MySQL, Raft-based stores like etcd and CockroachDB, and every sharded system from Cassandra to DynamoDB.',
			explainInFive: [
				'Partitioning splits data across machines so no single one holds it all.',
				'Replication copies each partition so a machine loss is survivable and reads can spread.',
				'Each partition has a leader that takes the writes and followers that copy them.',
				'Replication is usually asynchronous, so a follower can lag and a reader can see stale data.',
				'The hard part is a leader loss that does not split the cluster into two leaders.',
			],
			productionFailure:
				'A network partition makes two nodes each believe they are leader, both accept writes, and the copies diverge with no clean way to merge.',
		},
	},
	{
		id: 'redis',
		slug: 'redis',
		title: 'How Redis works',
		lede: 'An in-memory data structure server that answers one command at a time from RAM, with durability and replication bolted on.',
		modules: ['38', '46'],
		kind: 'component',
		domain: 'Infrastructure and platform',
		difficulty: 'mid',
		components: [],
		patterns: ['caching-strategies', 'replication'],
		graph: {
			nodes: [
				{
					id: 'client',
					label: 'Redis client',
					role: 'client',
					partition: 0,
					note: 'Speaks RESP over one connection',
				},
				{
					id: 'server',
					label: 'Redis server',
					role: 'service',
					partition: 1,
					note: 'Single thread, serves one command at a time',
				},
				{
					id: 'types',
					label: 'Data structures',
					role: 'store',
					partition: 2,
					responsibilities: ['strings and hashes', 'lists and sets', 'sorted sets', 'streams'],
				},
				{
					id: 'disk',
					label: 'Persistence',
					role: 'store',
					partition: 2,
					note: 'RDB snapshot and AOF append log',
				},
				{
					id: 'replica',
					label: 'Replica',
					role: 'store',
					partition: 2,
					note: 'Asynchronous copy of the dataset',
				},
				{
					id: 'model',
					label: 'key -> value',
					role: 'store',
					annotation: true,
					beside: 'types',
					note: 'with an optional TTL',
				},
			],
			edges: [
				{ from: 'client', to: 'server', label: 'RESP command', kind: 'request' },
				{ from: 'server', to: 'types', label: 'read / write', kind: 'write' },
				{ from: 'types', to: 'server', label: 'result', kind: 'response' },
				{ from: 'server', to: 'disk', label: 'BGSAVE / append', kind: 'async' },
				{ from: 'server', to: 'replica', label: 'replicate stream', kind: 'async' },
			],
		},
		levels: [
			{
				rung: 'know',
				seniority: 'mid',
				text: 'Redis keeps key-value data in memory and serves commands from a single thread, so a read never touches disk.',
			},
			{
				rung: 'deeper',
				seniority: 'senior',
				text: 'It offers real data structures (strings, hashes, lists, sets, sorted sets), optional persistence (RDB snapshot and AOF log), and async replication to replicas.',
			},
			{
				rung: 'production',
				seniority: 'staff',
				text: 'Run Redis Cluster to shard by hash slot, decide between RDB and AOF by your recovery point, and watch for a single hot key on one shard, because one thread serves it.',
			},
		],
		anchors: {
			whereItRuns:
				'Redis, Valkey, and Amazon ElastiCache or Memorystore. Behind caches, rate limiters, sessions, leaderboards, and queues (with Redis Streams).',
			explainInFive: [
				'Redis is an in-memory key-value store that answers commands from RAM.',
				'It serves commands on a single thread, so one command runs at a time and each is fast.',
				'It is more than a cache: it has hashes, lists, sets, and sorted sets as first-class types.',
				'Durability is optional, through a point-in-time snapshot (RDB) or an append-only log (AOF).',
				'Replication and clustering scale reads and capacity, but one key still lives on one shard.',
			],
			productionFailure:
				'A single hot key saturates one Redis shard, because a single thread serves that key, and the whole cluster slows for everyone who hits it.',
		},
	},
];

export function findDesign(slug: string): Design | undefined {
	return designs.find((d) => d.slug === slug);
}

/**
 * The designs that render on the new template, that is, the ones that opted in
 * with a `graph`. Everything else keeps the older prose page. The browse
 * workspace, the dependency map, and the length check all read this list, so a
 * design moves to the new template by gaining a graph, and nothing else.
 */
export function templatedDesigns(): Design[] {
	return designs.filter((d) => Boolean(d.graph));
}
