/**
 * Component designs: one piece a product page hand-waves, opened up on its own.
 */
import type { Design } from './types';

export const redis: Design = {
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
	finalGraph: {
		nodes: [
			{ id: 'client', label: 'Client libraries', role: 'client', note: 'One connection per application process', partition: 0 },
			{ id: 'proxy', label: 'Connection proxy', role: 'service', note: 'Twemproxy, Envoy, or the cluster client that follows MOVED replies', partition: 1 },
			{ id: 'primary', label: 'Redis primary', role: 'service', responsibilities: ['One command at a time', 'Serve reads and writes', 'Append to the AOF'], partition: 2 },
			{ id: 'types', label: 'Data structures', role: 'cache', note: 'Strings, hashes, lists, sets, sorted sets in RAM', partition: 2 },
			{ id: 'rdb', label: 'RDB snapshot', role: 'store', note: 'Point-in-time file, fast restore, can lose the tail', partition: 3 },
			{ id: 'aof', label: 'Append-only log', role: 'store', note: 'everysec by default: at most one second lost', partition: 3 },
			{ id: 'replica', label: 'Replica and failover', role: 'service', note: 'Replicates the primary; failover loses un-replicated writes', partition: 3 },
			{ id: 'streams', label: 'Streams and pub/sub', role: 'queue', note: 'The same data as a log, for consumers', partition: 3 },
			{ id: 'metrics', label: 'Metrics', role: 'store', note: 'Keyspace hits, evictions, latency percentiles, replication offset', partition: 4 },
			{
				id: 'schema',
				label: 'SET session:42 "..." EX 3600\nkey -> value, with an optional expiry',
				role: 'store',
				annotation: true,
				beside: 'types',
				partition: 2,
			},
		],
		edges: [
			{ from: 'client', to: 'proxy', label: 'RESP over TCP', kind: 'request' },
			{ from: 'proxy', to: 'primary', label: 'command routed to the shard', kind: 'request' },
			{ from: 'primary', to: 'types', label: 'read / write the value', kind: 'write' },
			{ from: 'primary', to: 'rdb', label: 'BGSAVE', kind: 'async' },
			{ from: 'primary', to: 'aof', label: 'append, fsync everysec', kind: 'write' },
			{ from: 'primary', to: 'replica', label: 'replication stream', kind: 'async' },
			{ from: 'primary', to: 'streams', label: 'XADD', kind: 'write' },
			{ from: 'primary', to: 'metrics', label: 'per-command latency', kind: 'async' },
		],
	},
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
		why: [
			'One thread per instance is the whole performance argument. No locks, no context switches, and each command is fast enough that a single core serves tens of thousands a second, which is why the real deployments are small clusters of big-memory machines rather than fleets of small ones.',
			'The data structures are the product. A sorted set gives you a leaderboard, a hash gives you an object, and a list or stream gives you a queue, so a design reaches for Redis and gets four building blocks in one dependency.',
			'Durability is a dial, not a fact. RDB is fast to restore but can lose the tail, AOF everysec loses at most a second, and the default trades a little durability for predictable latency. That dial is why the same store is safe for a cache and risky for a ledger, and why the choice is the design decision.',
			'Replication is asynchronous by default, so a failover can lose the last writes and two clients can briefly see different values. That is exactly why the products that need strong consistency put Redis on the read path and a database, or a consensus system, on the write path.',
			'One key lives on one shard. That bounds every multi-key command, which is why real designs keep related keys in one hash tag and why a single hot key is the failure everyone hits in production.',
		],
	},
};

export const distributedCache: Design = {
	id: 'distributed-cache-component',
	slug: 'distributed-cache-component',
	title: 'How a distributed cache works',
	lede: 'A cache spread across many nodes with partitioning and replication, so capacity and throughput grow past one machine.',
	modules: ['38', '46', '06'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: ['redis'],
	patterns: ['caching-strategies', 'partitioning', 'replication', 'cache-invalidation'],
	graph: {
		nodes: [
			{
				id: 'app',
				label: 'Application',
				role: 'client',
				partition: 0,
				note: 'Reads the cache first, the database on a miss',
			},
			{
				id: 'cluster',
				label: 'Cache cluster',
				role: 'service',
				partition: 1,
				note: 'Routes each key to one node by hash',
			},
			{
				id: 'node',
				label: 'Cache node',
				role: 'service',
				partition: 1,
				note: 'One shard of the key space',
			},
			{
				id: 'memory',
				label: 'In-memory store',
				role: 'cache',
				partition: 2,
				responsibilities: ['key to value', 'TTL per entry', 'LRU eviction'],
			},
			{
				id: 'replica',
				label: 'Replica',
				role: 'store',
				partition: 2,
				note: 'A copy of a shard, for failover',
			},
			{
				id: 'map',
				label: 'key -> node',
				role: 'store',
				annotation: true,
				beside: 'memory',
				note: 'by consistent hashing',
			},
		],
		edges: [
			{ from: 'app', to: 'cluster', label: 'GET key', kind: 'request' },
			{ from: 'cluster', to: 'node', label: 'route by hash', kind: 'request' },
			{ from: 'node', to: 'memory', label: 'read / write', kind: 'write' },
			{ from: 'memory', to: 'node', label: 'value or miss', kind: 'response' },
			{ from: 'node', to: 'replica', label: 'replicate', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A distributed cache splits the key space across many nodes, so total memory and throughput grow past one machine. Each key lives on one node, chosen by a hash, and a read that hits that node never touches disk.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'A client or a proxy hashes the key to pick the node, with consistent hashing so a node join or loss moves only its share. Each shard keeps a replica, so one lost node is not a lost slice, and the cache runs cache-aside: the app reads the cache, and on a miss reads the database and fills the entry.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive fix for a cold cache is to let every caller rebuild from the database at once, a stampede onto the origin. The answer is a lock on the miss, stale-while-revalidate, or request coalescing, plus a plan for the hot key that lands on one shard and an invalidation that stops a value going stale forever.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Reads the cache first, the database on a miss' },
			{ id: 'router', label: 'Cache client or proxy', role: 'service', partition: 1, note: 'Hashes the key and holds the shard map' },
			{ id: 'shard', label: 'Cache node', role: 'service', partition: 2, responsibilities: ['Owns one shard of the key space', 'Serves hits from RAM'] },
			{ id: 'memory', label: 'In-memory store', role: 'cache', partition: 2, note: 'key to value, a TTL per entry, LRU eviction', design: 'redis' },
			{ id: 'ring', label: 'Hash ring', role: 'store', partition: 2, note: 'Consistent hashing: a join or loss moves only its share' },
			{ id: 'replica', label: 'Replica', role: 'store', partition: 3, note: 'A copy of the shard, so a lost node is not a lost slice' },
			{ id: 'origin', label: 'Origin database', role: 'store', partition: 3, note: 'The cache protects it; the app reads and fills on a miss', design: 'relational-database' },
			{ id: 'miss', label: 'Miss protection', role: 'service', partition: 3, note: 'A lock on the miss, stale-while-revalidate, or request coalescing' },
			{ id: 'invalidate', label: 'Invalidation', role: 'service', partition: 3, note: 'TTL or a write-through path, so a value cannot go stale forever' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Hit rate, eviction rate, the hot key, per-shard load' },
			{ id: 'schema', label: 'GET key -> value or miss\nSET key value EX 3600\nkey -> node by consistent hashing', role: 'store', annotation: true, beside: 'memory', partition: 2 },
		],
		edges: [
			{ from: 'app', to: 'router', label: 'GET key', kind: 'request' },
			{ from: 'router', to: 'shard', label: 'route by hash', kind: 'request' },
			{ from: 'shard', to: 'memory', label: 'read / write', kind: 'write' },
			{ from: 'memory', to: 'shard', label: 'value or miss', kind: 'response' },
			{ from: 'shard', to: 'replica', label: 'replicate', kind: 'async' },
			{ from: 'shard', to: 'miss', label: 'on a miss', kind: 'request' },
			{ from: 'miss', to: 'origin', label: 'read and fill', kind: 'read' },
			{ from: 'shard', to: 'invalidate', label: 'on write', kind: 'write' },
			{ from: 'shard', to: 'metrics', label: 'hit / miss counts', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Redis Cluster, Memcached fleets, and managed caches such as Amazon ElastiCache, Google Cloud Memorystore, and Azure Cache for Redis. It sits in front of a database in almost every read-heavy service.',
		explainInFive: [
			'A distributed cache keeps hot data in memory across many nodes, not one.',
			'Each key is hashed to one node, so capacity and read throughput scale with the fleet.',
			'A replica per shard means losing a node does not lose its keys.',
			'The usual pattern is cache-aside: read the cache, and on a miss read the database and fill it.',
			'The hard parts are a cold or lost shard, the stampede it causes, and keeping values fresh.',
		],
		productionFailure:
			'A hot or lost shard sends every request for its keys to the database at once, and the origin, sized for a fraction of the real read volume, falls over.',
		why: [
			'The shard map is the design. Hashing the key to one node is what lets capacity and read throughput grow by adding machines, and consistent hashing is why a node joining or leaving moves only its own share instead of reshuffling every key.',
			'Cache-aside, not write-through, is the default because it fails safe. The cache holds no source of truth, so a lost or cold shard reloads from the database rather than losing a write.',
			'The origin is sized for a fraction of the real read volume, which is exactly why a stampede is the failure. A cold shard, a deploy that flushes memory, or a hot key sends every miss to the database at once, so a lock, stale-while-revalidate, or request coalescing stands in front of it.',
			'A replica per shard is the difference between one lost node and one lost slice of the cache. When the node is gone, traffic shifts to the replica instead of the origin.',
			'The hot key is the one thing the hash cannot fix. Whatever the function, the key lands on one shard, so a single celebrity or a single counter saturates one node while the fleet idles, and real designs split the hot key or cache it separately.',
		],
	},
};

export const messageQueue: Design = {
	id: 'message-queue',
	slug: 'message-queue',
	title: 'How a message queue works',
	lede: 'A buffer that holds messages until a worker pulls and processes them, so a producer never waits on a consumer.',
	modules: ['47', '38', '41'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['backpressure', 'dead-letter-queue', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'producer', label: 'Producer', role: 'client', partition: 0, note: 'Sends and returns' },
			{
				id: 'queue',
				label: 'Queue',
				role: 'queue',
				partition: 1,
				note: 'Holds messages until a worker takes one',
			},
			{
				id: 'worker',
				label: 'Worker',
				role: 'service',
				partition: 2,
				note: 'Pulls one message, processes, acknowledges',
			},
			{
				id: 'inflight',
				label: 'In-flight',
				role: 'store',
				partition: 2,
				note: 'Hidden by a visibility timeout',
			},
			{
				id: 'dlq',
				label: 'Dead-letter queue',
				role: 'queue',
				partition: 3,
				note: 'Messages that fail repeatedly',
			},
		],
		edges: [
			{ from: 'producer', to: 'queue', label: 'enqueue', kind: 'write' },
			{ from: 'queue', to: 'worker', label: 'deliver one', kind: 'request' },
			{ from: 'worker', to: 'queue', label: 'ack / nack', kind: 'response' },
			{ from: 'worker', to: 'inflight', label: 'hide until ack', kind: 'write' },
			{ from: 'worker', to: 'dlq', label: 'dead-letter', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A queue holds a message until a consumer is ready, so a producer hands off and returns instead of waiting. One message goes to one worker, which is different from a log where many consumers read the same stream.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Delivery is at-least-once: a worker pulls a message, the message is hidden for a visibility timeout, and an ack deletes it. If the worker dies before the ack, the message reappears, so the handler has to be idempotent. A message that fails too often moves to a dead-letter queue.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The hard part is the visibility timeout. Too short and a slow handler gets a duplicate the moment the window expires; too long and a crash stalls redelivery. Size it above the worst-case handler time, make the handler idempotent, and watch a poison message that cycles until it drains the dead-letter queue dry.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'producer', label: 'Producer', role: 'client', partition: 0, note: 'Sends a message and returns' },
			{ id: 'api', label: 'Queue service', role: 'service', partition: 1, responsibilities: ['Accept and store the message', 'Track delivery and acknowledgements'] },
			{ id: 'queue', label: 'Message store', role: 'queue', partition: 2, note: 'The ordered buffer of messages' },
			{ id: 'inflight', label: 'In-flight set', role: 'store', partition: 2, note: 'Delivered messages hidden for a visibility timeout' },
			{ id: 'worker', label: 'Worker fleet', role: 'service', partition: 3, note: 'Pull, process, acknowledge; the handler is idempotent' },
			{ id: 'dlq', label: 'Dead-letter queue', role: 'queue', partition: 3, note: 'Messages that fail on every attempt' },
			{ id: 'retry', label: 'Retry and backoff', role: 'service', partition: 3, note: 'Redelivery when the visibility timeout expires' },
			{ id: 'bound', label: 'Load shedding', role: 'service', partition: 4, note: 'Bound the queue; shed or backpressure when it is full' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Depth, in-flight count, redelivery rate, age of oldest' },
			{ id: 'schema', label: 'message: body + attributes\ndelivery: at-least-once, hidden until ack', role: 'store', annotation: true, beside: 'queue', partition: 2 },
		],
		edges: [
			{ from: 'producer', to: 'api', label: 'SendMessage', kind: 'request' },
			{ from: 'api', to: 'queue', label: 'enqueue, return', kind: 'write' },
			{ from: 'api', to: 'inflight', label: 'hide on delivery', kind: 'write' },
			{ from: 'worker', to: 'api', label: 'ReceiveMessage', kind: 'request' },
			{ from: 'api', to: 'worker', label: 'deliver one', kind: 'response' },
			{ from: 'worker', to: 'api', label: 'DeleteMessage (ack)', kind: 'response' },
			{ from: 'worker', to: 'dlq', label: 'dead-letter after N tries', kind: 'async' },
			{ from: 'api', to: 'retry', label: 'visibility timeout expires', kind: 'async' },
			{ from: 'api', to: 'bound', label: 'queue full', kind: 'async' },
			{ from: 'api', to: 'metrics', label: 'depth and redeliveries', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Amazon SQS, RabbitMQ, ActiveMQ, Google Cloud Pub/Sub, and Cloudflare Queues. It buffers work between a web request and a background worker in most services.',
		explainInFive: [
			'A queue is a buffer that holds messages until a worker is ready to process them.',
			'A producer sends a message and returns, so it never waits on the consumer.',
			'One message goes to one worker, and the worker acknowledges it when it is done.',
			'Delivery is at-least-once, so a crash before the ack means the message is redelivered.',
			'Messages that keep failing move to a dead-letter queue so they stop blocking the healthy path.',
		],
		productionFailure:
			'A handler runs longer than the visibility timeout, the message reappears while it is still being processed, and a second worker runs the same job a second time.',
		why: [
			'The queue exists to break the wait. The producer sends and returns, so a slow consumer never blocks a web request, and the two sides scale and fail independently, which is the whole reason a queue sits between them.',
			'Delivery is at-least-once because exactly-once would need a coordination the queue does not have. A worker that crashes after the effect but before the ack gets the message again, so the handler has to be idempotent, not the queue.',
			'The visibility timeout is the one number that matters. Too short and a slow handler gets a duplicate while it is still working, too long and a crash stalls redelivery for the whole window. SQS, RabbitMQ, and Cloudflare Queues all make you set it, because the queue cannot know how long your handler runs.',
			'The dead-letter queue turns a poison message from an outage into a queue. A message that fails on every attempt would otherwise cycle forever, blocking the partition it sits in with a retry that never succeeds.',
			'Bounding the queue is what keeps memory and backlog honest. An unbounded queue absorbs a spike until the disk fills, so a real design sheds or backpressures when the depth passes a line.',
		],
	},
};

export const distributedLog: Design = {
	id: 'distributed-log',
	slug: 'distributed-log',
	title: 'How a distributed log works',
	lede: 'An append-only, partitioned log that many consumers read independently and replay from any offset.',
	modules: ['47', '38', '51'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['partitioning', 'replication', 'backpressure', 'write-ahead-log'],
	graph: {
		nodes: [
			{ id: 'producer', label: 'Producer', role: 'client', partition: 0, note: 'Appends a record' },
			{
				id: 'broker',
				label: 'Broker',
				role: 'service',
				partition: 1,
				note: 'Leads a partition, serves reads and writes',
			},
			{
				id: 'partition',
				label: 'Partition log',
				role: 'store',
				partition: 2,
				responsibilities: ['ordered offsets', 'retained by time or size'],
			},
			{
				id: 'replica',
				label: 'Follower',
				role: 'store',
				partition: 2,
				note: 'A copy of the partition',
			},
			{
				id: 'consumer',
				label: 'Consumer',
				role: 'client',
				partition: 3,
				note: 'Reads at its own offset',
			},
			{
				id: 'offset',
				label: 'offset -> group',
				role: 'store',
				annotation: true,
				beside: 'partition',
				note: 'where each group has read',
			},
		],
		edges: [
			{ from: 'producer', to: 'broker', label: 'append record', kind: 'write' },
			{ from: 'broker', to: 'partition', label: 'append at offset', kind: 'write' },
			{ from: 'broker', to: 'replica', label: 'replicate', kind: 'async' },
			{ from: 'consumer', to: 'broker', label: 'fetch from offset', kind: 'read' },
			{ from: 'consumer', to: 'broker', label: 'commit offset', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Kafka is an append-only log. A producer appends a record, the record gets an offset, and it stays there. Consumers read at their own pace and keep their own position, so reading does not remove the record.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'A topic is split into partitions, each an ordered log, so throughput scales with the partition count and order holds only within one. Each partition has a leader broker and followers, and a consumer group splits the partitions among its members, tracking where each group has read by offset.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are rebalance and skew. A slow consumer stops fetching, falls off the group, and triggers a rebalance that stalls every partition, and one hot partition caps the topic because a group can have at most one reader per partition. Pick the partition key for spread, size the fetch and max-poll for the handler, and cap retention so the disk does not fill.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'producer', label: 'Producers', role: 'client', partition: 0, note: 'Append a record, keyed for spread' },
			{ id: 'broker', label: 'Leader broker', role: 'service', partition: 1, responsibilities: ['Append and assign the next offset', 'Serve reads for its partitions'] },
			{ id: 'partition', label: 'Partition log', role: 'store', partition: 2, note: 'Append-only, ordered by offset, retained by time or size' },
			{ id: 'followers', label: 'Follower replicas', role: 'store', partition: 2, note: 'Copy the partition; a record is committed once enough have it' },
			{ id: 'controller', label: 'Cluster controller', role: 'service', partition: 2, note: 'Elects leaders and tracks broker liveness' },
			{ id: 'group', label: 'Consumer group', role: 'client', partition: 3, note: 'Splits the partitions; one reader per partition' },
			{ id: 'offset', label: 'Committed offset', role: 'store', partition: 3, note: "Each group's own position, replayed on demand" },
			{ id: 'retention', label: 'Retention and compaction', role: 'service', partition: 4, note: 'Drop by time or size; compact by key for a changelog' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Consumer lag, in-sync replicas, under-replicated partitions' },
			{ id: 'schema', label: 'record: key, value, timestamp\noffset: the position in the partition', role: 'store', annotation: true, beside: 'partition', partition: 2 },
		],
		edges: [
			{ from: 'producer', to: 'broker', label: 'produce(topic, key)', kind: 'request' },
			{ from: 'broker', to: 'partition', label: 'append at the next offset', kind: 'write' },
			{ from: 'broker', to: 'followers', label: 'replicate', kind: 'async' },
			{ from: 'group', to: 'broker', label: 'fetch(topic, partition, offset)', kind: 'read' },
			{ from: 'group', to: 'offset', label: 'commit(group, offset)', kind: 'write' },
			{ from: 'controller', to: 'broker', label: 'elect leader, rebalance', kind: 'async' },
			{ from: 'broker', to: 'retention', label: 'drop or compact old segments', kind: 'async' },
			{ from: 'broker', to: 'metrics', label: 'lag and ISR', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Apache Kafka, Amazon Kinesis, Apache Pulsar, Redpanda, and Cloudflare K2. It is the event backbone behind Flink and Spark jobs feeding a warehouse.',
		explainInFive: [
			'Kafka is a durable, append-only log that records persist in after a producer writes them.',
			'A topic is split into partitions, and order is guaranteed only within a partition.',
			'Consumers read at their own offset, so many independent readers share one stream.',
			'Each partition is replicated, and a leader broker serves reads and writes for it.',
			'The hard parts are a rebalance when a consumer stalls and a hot partition that caps throughput.',
		],
		productionFailure:
			'One partition takes far more traffic than the rest, its single consumer cannot keep up, and the whole consumer group lags behind real time.',
		why: [
			'The append-only log is the design. Nothing is removed on read, so a record is immutable and retention is a policy, which is what lets many consumers read the same stream and replay a bad run without a second copy per reader.',
			"The offset is the consumer's own bookkeeping, not the log's. Kafka holds no per-message state for a reader, so one slow consumer lags without blocking a fast one, and a consumer can rewind by committing an older offset.",
			'Partitioning is what turns one broker into a cluster, and it is also the ceiling. Order holds only within a partition, and a group allows one reader per partition, so the partition count caps parallelism and one hot partition caps the topic.',
			'Replication is the durability dial. A record is committed once enough in-sync replicas have it, and the acknowledgement setting trades the tail of lost writes on a leader loss against write latency.',
			'Retention is a storage budget, not a delete on read. Keeping a week of events lets a new consumer replay from the start of the window, which is why the log doubles as the source for stream processors and change streams.',
		],
	},
};

export const streamProcessor: Design = {
	id: 'stream-processor',
	slug: 'stream-processor',
	title: 'How a stream processor works',
	lede: 'Computes over unbounded event streams with windows and joins, and turns a firehose into live aggregates.',
	modules: ['47', '38', '33'],
	kind: 'component',
	domain: 'Analytics and metrics',
	difficulty: 'senior',
	components: ['distributed-log'],
	patterns: ['exactly-once', 'event-sourcing', 'transactions'],
	graph: {
		nodes: [
			{ id: 'source', label: 'Source topic', role: 'queue', partition: 0, note: 'Kafka or Kinesis' },
			{
				id: 'job',
				label: 'Operator graph',
				role: 'service',
				partition: 1,
				note: 'Filters, keys, windows, joins',
			},
			{
				id: 'state',
				label: 'Keyed state',
				role: 'store',
				partition: 2,
				responsibilities: ['windowed counts', 'per-key aggregation'],
			},
			{
				id: 'sink',
				label: 'Sink',
				role: 'store',
				partition: 2,
				note: 'Output topic or table',
			},
			{
				id: 'checkpoint',
				label: 'Checkpoint',
				role: 'store',
				partition: 2,
				note: 'State and offset, for recovery',
			},
		],
		edges: [
			{ from: 'source', to: 'job', label: 'consume events', kind: 'read' },
			{ from: 'job', to: 'state', label: 'read / update', kind: 'write' },
			{ from: 'job', to: 'sink', label: 'emit result', kind: 'write' },
			{ from: 'job', to: 'checkpoint', label: 'snapshot', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A stream processor reads events as they arrive and computes over them in flight, without waiting for a batch. It is the difference between an hourly report and a live number.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'It works on a keyed stream: partition the events by key so all events for one user land on the same operator, then hold windowed state, a count over the last minute, or a join against a second stream. Time is the tricky part: event time is when the event happened, and a watermark decides how long to wait for late data.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'State has to survive a crash, so the processor checkpoints its state and the source offset together and replays from the checkpoint on restart. The exactly-once claim hides a cost: a transaction to the sink or an idempotent write. Watch for a hot key that piles state on one operator, and for state that never expires.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'source', label: 'Source topic', role: 'queue', partition: 0, note: 'Kafka or Kinesis, partitioned by key', design: 'distributed-log' },
			{ id: 'manager', label: 'Job manager', role: 'service', partition: 1, note: 'Plans the operator graph and restarts from the last checkpoint' },
			{ id: 'job', label: 'Operator graph', role: 'service', partition: 1, responsibilities: ['Filters, keys, windows, joins', 'One operator per key on each partition'] },
			{ id: 'state', label: 'Keyed state', role: 'store', partition: 2, note: 'Windowed counts and joins, held per key' },
			{ id: 'watermark', label: 'Watermarks', role: 'service', partition: 2, note: 'Wait a bounded time for late data, then drop the rest' },
			{ id: 'checkpoint', label: 'Checkpoint store', role: 'store', partition: 2, note: 'State and source offset saved together', design: 'object-store-component' },
			{ id: 'timer', label: 'Window trigger', role: 'service', partition: 3, note: 'Emits when the window closes or the watermark passes' },
			{ id: 'sink', label: 'Sink', role: 'store', partition: 3, note: 'Output topic or table, written idempotently' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Throughput, checkpoint duration, state size, lag' },
			{ id: 'schema', label: 'stream.keyBy(key).window(1m).reduce(count)\nstate + offset, checkpointed together', role: 'store', annotation: true, beside: 'state', partition: 2 },
		],
		edges: [
			{ from: 'source', to: 'job', label: 'consume events', kind: 'read' },
			{ from: 'manager', to: 'job', label: 'plan and restart', kind: 'request' },
			{ from: 'job', to: 'state', label: 'read / update keyed state', kind: 'write' },
			{ from: 'state', to: 'job', label: 'current value', kind: 'response' },
			{ from: 'job', to: 'watermark', label: 'event time', kind: 'async' },
			{ from: 'watermark', to: 'timer', label: 'window may close', kind: 'async' },
			{ from: 'timer', to: 'sink', label: 'emit the aggregate', kind: 'write' },
			{ from: 'job', to: 'checkpoint', label: 'snapshot state + offset', kind: 'async' },
			{ from: 'job', to: 'metrics', label: 'throughput and state size', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Apache Flink, Kafka Streams, Spark Structured Streaming, and Google Cloud Dataflow. It feeds live dashboards, alerts, and feature pipelines from a Kafka or Kinesis stream.',
		explainInFive: [
			'A stream processor computes over events as they arrive, not after the fact in a batch.',
			'It keys the stream so all events for one entity land on the same operator.',
			'It holds windowed state, like a count over the last minute, and emits as the window closes.',
			'It checkpoints state and offset together, so a crash replays from a known point.',
			'The hard parts are late data, unbounded state, and a hot key that piles work on one operator.',
		],
		productionFailure:
			'State grows without bound because no window expires it, the operator runs out of memory, and the job restarts in a loop, replaying the same state.',
		why: [
			'State is the design. A running count per key is the whole difference between a stream processor and a message queue, and the window and watermark exist only to bound how much of that state stays live.',
			'Event time, not arrival time, is why watermarks exist. A phone that went offline and uploaded late makes processing time lie, so the job waits a bounded period for stragglers and drops the rest, which is a product decision about how late is too late.',
			'Checkpointing state with the source offset is what makes recovery cheap. A restart resumes from the last snapshot instead of replaying the stream from the beginning, which is why Flink and Kafka Streams checkpoint on a timer.',
			'Exactly-once is a claim about the sink, not the operator. It needs an idempotent write or a real transaction with the sink, and without one a crash mid-window double counts, which is why the honest answer is at-least-once with an idempotent sink.',
			'Keying is the parallelism unit, and the hot key is its cost. All events for one user land on one operator, so one busy key piles state and CPU on one task while the cluster idles, and state that never expires is how a job runs out of memory.',
		],
	},
};

export const batchEngine: Design = {
	id: 'batch-engine',
	slug: 'batch-engine',
	title: 'How a batch engine works',
	lede: 'Processes bounded datasets in parallel across a cluster, the workhorse for large offline jobs, backfills, and reports.',
	modules: ['47', '33', '51'],
	kind: 'component',
	domain: 'Analytics and metrics',
	difficulty: 'mid',
	components: ['object-store-component'],
	patterns: ['partitioning', 'materialized-views'],
	graph: {
		nodes: [
			{ id: 'job', label: 'Client', role: 'client', partition: 0, note: 'Submits a job' },
			{
				id: 'coordinator',
				label: 'Coordinator',
				role: 'service',
				partition: 1,
				note: 'Plans stages, splits the input',
			},
			{
				id: 'worker',
				label: 'Worker',
				role: 'service',
				partition: 2,
				note: 'Runs one task over a partition',
			},
			{
				id: 'input',
				label: 'Input files',
				role: 'store',
				partition: 2,
				note: 'Partitioned files in the object store',
			},
			{
				id: 'shuffle',
				label: 'Shuffle',
				role: 'store',
				partition: 2,
				note: 'Records exchanged between stages',
			},
			{
				id: 'output',
				label: 'Output files',
				role: 'store',
				partition: 3,
				note: 'Written back as files or a table',
			},
		],
		edges: [
			{ from: 'job', to: 'coordinator', label: 'submit job', kind: 'request' },
			{ from: 'coordinator', to: 'worker', label: 'assign task', kind: 'request' },
			{ from: 'worker', to: 'input', label: 'read partition', kind: 'read' },
			{ from: 'worker', to: 'shuffle', label: 'exchange', kind: 'write' },
			{ from: 'worker', to: 'output', label: 'write result', kind: 'write' },
			{ from: 'worker', to: 'coordinator', label: 'task done', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A batch engine runs a job over a fixed dataset, splits it into partitions, and runs the partitions in parallel across many machines. It is for work over all history, not for a live query.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'A job is a graph of stages: map and filter, then a shuffle that groups records by key, then a reduce or a join. The shuffle is the expensive part, because every record moves across the network. The engine retries a lost task, so a slow worker does not fail the job, and it recomputes only the lost partition.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are skew and shuffle size. One key with far more records makes a single task run alone while the cluster waits, and a shuffle that does not fit on disk fails the stage. Sample the keys, salt the hot one, size the partitions, and pick the file format and compression, because the object store is the real bottleneck.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Submits a job' },
			{ id: 'coordinator', label: 'Coordinator', role: 'service', partition: 1, responsibilities: ['Plan the stages, split the input', 'Schedule one task per partition'] },
			{ id: 'worker', label: 'Worker fleet', role: 'service', partition: 2, note: 'Runs a task, retried on another worker if lost' },
			{ id: 'input', label: 'Input files', role: 'store', partition: 2, note: 'Partitioned files in the object store', design: 'object-store-component' },
			{ id: 'shuffle', label: 'Shuffle', role: 'store', partition: 2, note: 'Records regrouped by key between stages, written to disk' },
			{ id: 'skew', label: 'Skew handling', role: 'service', partition: 3, note: 'Salt or pre-aggregate the hot key so one task does not run alone' },
			{ id: 'output', label: 'Output', role: 'store', partition: 3, note: 'Columnar files or a table for the next reader' },
			{ id: 'catalog', label: 'Table catalog', role: 'store', partition: 3, note: 'Registers the result for the warehouse', design: 'olap-warehouse' },
			{ id: 'storage', label: 'Object store', role: 'store', partition: 4, note: 'Durability and cheap capacity; the file layout is the bottleneck', design: 'object-store-component' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Stage time, shuffle bytes, spill, task retries' },
			{ id: 'schema', label: 'read().filter().map().groupByKey().reduce()\nthe shuffle is where a job lives or dies', role: 'store', annotation: true, beside: 'shuffle', partition: 2 },
		],
		edges: [
			{ from: 'client', to: 'coordinator', label: 'submit job', kind: 'request' },
			{ from: 'coordinator', to: 'input', label: 'split by files', kind: 'read' },
			{ from: 'coordinator', to: 'worker', label: 'assign task', kind: 'request' },
			{ from: 'worker', to: 'input', label: 'read partition', kind: 'read' },
			{ from: 'worker', to: 'shuffle', label: 'exchange by key', kind: 'write' },
			{ from: 'worker', to: 'output', label: 'write result', kind: 'write' },
			{ from: 'worker', to: 'coordinator', label: 'task done', kind: 'response' },
			{ from: 'output', to: 'catalog', label: 'register the table', kind: 'write' },
			{ from: 'coordinator', to: 'skew', label: 'hot key seen', kind: 'async' },
			{ from: 'worker', to: 'metrics', label: 'stage and shuffle stats', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Apache Spark, Hadoop MapReduce, Amazon EMR, and Google Cloud Dataproc. It builds nightly reports, backfills, and the tables a warehouse serves.',
		explainInFive: [
			'A batch engine runs a job over a fixed dataset, in parallel across a cluster.',
			'It splits the input into partitions and runs one task per partition on a worker.',
			'A shuffle groups records by key between stages, and it moves data across the network.',
			'A lost task is retried, so the job finishes without recomputing everything.',
			'The hard parts are a hot key that leaves one task running alone, and a shuffle too big for disk.',
		],
		productionFailure:
			'One partition holds a single hot key, every other task finishes and idles, and the last task runs for hours, so the whole job waits on the slowest partition.',
		why: [
			'The shuffle is where a batch job lives or dies. Reading and mapping are embarrassingly parallel, but a group-by or join moves every record across the network and onto disk, so the key that balances the shuffle, not the compute, sets the runtime.',
			'One hot key leaves a single task running after the rest finish. Salting the key or pre-aggregating it is the fix, and it matters because the whole job waits on the slowest partition even when every other worker is idle.',
			'The object store is treated as the bottleneck it is, because it is. Reading fewer, larger files in a columnar format with compression beats thousands of small reads, and sizing a partition to fit in memory avoids the spill that turns a fast stage into a slow one.',
			'Retrying a lost task, and never recomputing a finished one, is what makes a cluster of cheap machines reliable. A worker is expected to fail, so the coordinator re-runs only its partition and the job still finishes.',
			'A batch engine trades freshness for throughput on purpose. It reads all history and writes a result that does not need to be live, which is why nightly reports, backfills, and the tables a warehouse serves still run here rather than as a streaming job.',
		],
	},
};

export const changeDataCapture: Design = {
	id: 'change-data-capture',
	slug: 'change-data-capture',
	title: 'How change data capture works',
	lede: 'Reads a database write-ahead log and republishes each change as an event, so derived stores stay in sync without dual writes.',
	modules: ['37', '47', '38'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: ['distributed-log'],
	patterns: ['transactional-outbox', 'event-sourcing', 'write-ahead-log'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Writes one row' },
			{
				id: 'db',
				label: 'Database',
				role: 'service',
				partition: 1,
				note: 'Applies the change, then logs it',
			},
			{
				id: 'wal',
				label: 'Write-ahead log',
				role: 'store',
				partition: 2,
				responsibilities: ['ordered change log', 'the source of truth'],
			},
			{
				id: 'connector',
				label: 'CDC connector',
				role: 'service',
				partition: 2,
				note: 'Tails the log, one event per change',
			},
			{
				id: 'stream',
				label: 'Change stream',
				role: 'queue',
				partition: 3,
				note: 'Ordered change events',
			},
			{
				id: 'sink',
				label: 'Derived store',
				role: 'store',
				partition: 3,
				note: 'A search index or cache',
			},
		],
		edges: [
			{ from: 'app', to: 'db', label: 'write row', kind: 'write' },
			{ from: 'db', to: 'wal', label: 'append first', kind: 'write' },
			{ from: 'connector', to: 'wal', label: 'tail', kind: 'read' },
			{ from: 'connector', to: 'stream', label: 'publish change', kind: 'write' },
			{ from: 'stream', to: 'sink', label: 'apply change', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Change data capture reads the log a database already writes for durability and turns each change into an event. Downstream stores update from the event, so the application never writes to two systems and never lets them drift apart.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The database records every change in a write-ahead or oplog before applying it, so a connector can tail that log in commit order and publish an insert, update, or delete as an event. Consumers apply the events to a search index, a cache, or an analytics store. It is the reliable half of the transactional outbox, because the log is already durable and ordered.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The hard parts are schema change, initial snapshot, and tombstones. A column added to the database must not break the connector, so it carries schema history. A new consumer needs a consistent snapshot plus the change stream from that point, or it misses writes in between. A delete arrives as a tombstone the consumer must interpret. Replication slots hold the log open, so an idle consumer can fill the source disk.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Writes one row to the database' },
			{ id: 'db', label: 'Database', role: 'service', partition: 1, note: 'Applies the change, and logs it first', design: 'relational-database' },
			{ id: 'wal', label: 'Write-ahead log', role: 'store', partition: 2, note: 'The ordered, durable record the database already keeps' },
			{ id: 'connector', label: 'CDC connector', role: 'service', partition: 2, note: 'Tails the log in commit order, one event per change' },
			{ id: 'stream', label: 'Change stream', role: 'queue', partition: 3, note: 'Ordered insert, update, and delete events', design: 'distributed-log' },
			{ id: 'snapshot', label: 'Consistent snapshot', role: 'store', partition: 3, note: "A new consumer's start, taken before it follows the stream" },
			{ id: 'slot', label: 'Replication slot', role: 'service', partition: 3, note: 'Holds the log open; an idle consumer fills the source disk' },
			{ id: 'sink', label: 'Derived store', role: 'store', partition: 4, note: 'A search index or a cache, kept in sync without a dual write' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Consumer lag, slot lag, schema history, tombstone rate' },
			{ id: 'schema', label: 'op: insert | update | delete\nafter: { id, total, status }', role: 'store', annotation: true, beside: 'stream', partition: 3 },
		],
		edges: [
			{ from: 'app', to: 'db', label: 'write row', kind: 'write' },
			{ from: 'db', to: 'wal', label: 'log before apply', kind: 'write' },
			{ from: 'connector', to: 'wal', label: 'tail the log', kind: 'read' },
			{ from: 'connector', to: 'stream', label: 'publish one event per change', kind: 'write' },
			{ from: 'snapshot', to: 'stream', label: 'follow from this point', kind: 'read' },
			{ from: 'stream', to: 'sink', label: 'apply the change', kind: 'async' },
			{ from: 'wal', to: 'slot', label: 'held open by the slot', kind: 'async' },
			{ from: 'stream', to: 'metrics', label: 'lag and tombstones', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Debezium against PostgreSQL, MySQL, MongoDB, and Oracle, plus AWS Database Migration Service, DynamoDB Streams, and Google Cloud Datastream. It feeds search indexes and caches from a Postgres or MySQL primary.',
		explainInFive: [
			'Change data capture reads the log the database already writes and republishes each change as an event.',
			'The database logs a change before applying it, so the log is ordered and durable.',
			'A connector tails that log and publishes inserts, updates, and deletes in commit order.',
			'Derived stores, a search index or a cache, update from the events instead of a dual write.',
			'The hard parts are schema changes, a new consumer that needs a snapshot, and holding the log open.',
		],
		productionFailure:
			'A connector stops advancing, the database holds the write-ahead log open for it, and the source disk fills until writes fail.',
		why: [
			"The database's own log is the design. It is already durable and in commit order for recovery, so tailing it adds no new failure point to the write path and no dual write the application has to keep consistent.",
			'Derived stores update from the event, not a second write, which is why a search index or a cache stops drifting. The application writes one place, and every derived view follows the same ordered stream.',
			'A new consumer needs a snapshot and then the stream from that position, or it misses every write in between. That is the one hard handoff in change data capture, and it is why Debezium and DynamoDB Streams both give a consistent starting point.',
			'Deletes arrive as tombstones, not as missing events, so a consumer can tell a delete from a row it never saw. Reading a delete wrong is how a search index keeps a document that no longer exists.',
			'The replication slot is the quiet risk. It holds the source log open for a consumer, so one that stops advancing fills the source disk until writes fail, which is why slot lag is watched and not assumed.',
		],
	},
};

export const relationalDatabase: Design = {
	id: 'relational-database',
	slug: 'relational-database',
	title: 'How a relational database works',
	lede: 'Stores rows in tables with SQL, joins, and ACID transactions, the default for data that needs constraints and correctness.',
	modules: ['37', '38', '41'],
	kind: 'component',
	domain: 'Storage and files',
	difficulty: 'senior',
	components: [],
	patterns: ['transactions', 'replication', 'write-ahead-log', 'lsm-vs-btree'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'SQL over a connection' },
			{
				id: 'engine',
				label: 'Query engine',
				role: 'service',
				partition: 1,
				note: 'Parse, plan, execute',
			},
			{
				id: 'btree',
				label: 'B-tree storage',
				role: 'store',
				partition: 2,
				responsibilities: ['rows in pages', 'indexes by key'],
			},
			{
				id: 'wal',
				label: 'Write-ahead log',
				role: 'store',
				partition: 2,
				note: 'Written before the page, for crash recovery',
			},
			{
				id: 'replica',
				label: 'Replica',
				role: 'store',
				partition: 3,
				note: 'Streaming copy for reads and failover',
			},
			{
				id: 'model',
				label: 'row -> table',
				role: 'store',
				annotation: true,
				beside: 'btree',
				note: 'keyed by a primary key',
			},
		],
		edges: [
			{ from: 'app', to: 'engine', label: 'SQL statement', kind: 'request' },
			{ from: 'engine', to: 'btree', label: 'read / write page', kind: 'write' },
			{ from: 'btree', to: 'engine', label: 'rows', kind: 'response' },
			{ from: 'engine', to: 'wal', label: 'append change', kind: 'write' },
			{ from: 'engine', to: 'replica', label: 'stream changes', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A relational database stores rows in tables and answers SQL. It gives you constraints, a key is unique and a value is not null, and transactions, so a group of writes all take effect or none does. That is why money and orders live here.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'A transaction is ACID: atomic, consistent, isolated, durable. Isolation has levels, because serializable costs concurrency, so a read sees committed data or a snapshot depending on the level. Under the covers, a B-tree maps a key to a page, a buffer pool keeps hot pages in memory, and every change is written to a write-ahead log before the page, so a crash can replay it.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are lock contention, bloat, and an unbounded query. A long transaction holds locks and blocks writers, update-heavy tables bloat and need vacuum, and an unindexed query scans a whole table. Use the right isolation level, keep transactions short, index the columns you filter on, and read from a replica to move reporting load off the primary.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'SQL over a connection, or an ORM' },
			{ id: 'engine', label: 'Query engine', role: 'service', partition: 1, responsibilities: ['Parse, plan, and execute', 'Choose an access path over the indexes'] },
			{ id: 'txn', label: 'Transactions', role: 'service', partition: 2, note: 'Atomicity and isolation around a group of writes' },
			{ id: 'buffer', label: 'Buffer pool', role: 'cache', partition: 2, note: 'Hot pages kept in memory' },
			{ id: 'btree', label: 'B-tree storage', role: 'store', partition: 2, note: 'Rows in pages, indexes by key' },
			{ id: 'wal', label: 'Write-ahead log', role: 'store', partition: 2, note: 'Written before the page, so a crash replays' },
			{ id: 'replica', label: 'Read replica', role: 'store', partition: 3, note: 'Streams the log; serves reporting and can fail over' },
			{ id: 'vacuum', label: 'Vacuum and compaction', role: 'service', partition: 3, note: 'Reclaim old row versions and stale pages' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Lock waits, cache hit ratio, replication lag, bloat' },
			{ id: 'schema', label: 'BEGIN; UPDATE ...; COMMIT;\nrow -> page, keyed by a primary key', role: 'store', annotation: true, beside: 'btree', partition: 2 },
		],
		edges: [
			{ from: 'app', to: 'engine', label: 'SQL statement', kind: 'request' },
			{ from: 'engine', to: 'txn', label: 'begin / commit', kind: 'request' },
			{ from: 'txn', to: 'btree', label: 'read / write page', kind: 'write' },
			{ from: 'engine', to: 'buffer', label: 'page lookup', kind: 'read' },
			{ from: 'buffer', to: 'btree', label: 'miss: read the page', kind: 'read' },
			{ from: 'engine', to: 'wal', label: 'append change', kind: 'write' },
			{ from: 'engine', to: 'replica', label: 'stream the log', kind: 'async' },
			{ from: 'btree', to: 'vacuum', label: 'old row versions', kind: 'async' },
			{ from: 'engine', to: 'metrics', label: 'lock waits, lag', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'PostgreSQL, MySQL, and SQL Server on one node, and Amazon Aurora, Google Cloud SQL, CockroachDB, and Cloud Spanner when it must scale or span regions. It is the system of record behind almost every application.',
		explainInFive: [
			'A relational database stores rows in tables and answers SQL, with constraints and joins.',
			'Transactions make a group of writes all-or-nothing, so a partial change never lands.',
			'A B-tree maps a key to a page, and a buffer pool keeps hot pages in memory.',
			'Every change is written to a write-ahead log first, so a crash can replay it.',
			'The hard parts are lock contention, table bloat, and a query that scans without an index.',
		],
		productionFailure:
			'A long-running transaction holds a lock on a hot row, every write to that row queues behind it, and the application stalls until a timeout fires.',
		why: [
			'The write-ahead log is the spine. A change is durable the moment it is logged, not when the page is written, so a crash replays the log instead of corrupting a half-written page, and that ordering is what lets transactions promise atomicity.',
			'The isolation level is a trade, not a setting to ignore. Serializable is correct and slow, a snapshot level is fast and can hide a write skew, and PostgreSQL, MySQL, and SQL Server all ship a default that is a compromise between the two.',
			'Indexes are the difference between a lookup and a scan. The planner can only use the indexes that exist, so a query that filters or joins on an unindexed column reads the whole table, and that is a design choice made when the schema is written, not when the query is slow.',
			'Keeping transactions short is what keeps writers moving. A long transaction holds locks and blocks every writer to the same row, which is why an interactive session left open on a hot row stalls the application until a timeout fires.',
			'The replica lags, and that is the point. Streaming a copy is how reporting load and read traffic move off the primary, at the cost that a read can be a moment behind the write, so a read-after-write path stays on the primary.',
		],
	},
};

export const keyValueStore: Design = {
	id: 'key-value-store-component',
	slug: 'key-value-store-component',
	title: 'How a key-value store works',
	lede: 'Maps a key to an opaque value with very low latency, the simplest store to scale horizontally.',
	modules: ['37', '46', '38'],
	kind: 'component',
	domain: 'Storage and files',
	difficulty: 'mid',
	components: [],
	patterns: ['partitioning', 'replication', 'consistent-hashing', 'consistency-models'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'GET / PUT key' },
			{
				id: 'node',
				label: 'Storage node',
				role: 'service',
				partition: 1,
				note: 'Owns a range of keys',
			},
			{
				id: 'store',
				label: 'On-disk store',
				role: 'store',
				partition: 2,
				responsibilities: ['key to value', 'LSM or B-tree'],
			},
			{
				id: 'replica',
				label: 'Replica',
				role: 'store',
				partition: 2,
				note: 'A copy for reads and failover',
			},
			{
				id: 'model',
				label: 'key -> opaque value',
				role: 'store',
				annotation: true,
				beside: 'store',
				note: 'no schema, no joins',
			},
		],
		edges: [
			{ from: 'client', to: 'node', label: 'get / put', kind: 'request' },
			{ from: 'node', to: 'store', label: 'read / write', kind: 'write' },
			{ from: 'store', to: 'node', label: 'value', kind: 'response' },
			{ from: 'node', to: 'replica', label: 'replicate', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A key-value store maps a key to a value and nothing more: no schema, no joins. That makes it the simplest store to shard, because a key goes to one node and the value comes back, often in under a millisecond.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'It shards by key, by range or a hash, and replicates each shard, so capacity and read throughput scale and a lost node is not a lost slice. Consistency is a dial: a quorum read and write give strong consistency at higher latency, while a single-node read is fast but can be stale. The value is usually a small set of bytes, not a document.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are a hot key, a lost quorum, and a tombstone storm. One key taking most of the traffic lands on one node whatever the hash, a partition without a quorum refuses writes to stay consistent, and a delete-heavy workload leaves tombstones that slow reads until compaction. Choose a key with spread, and know what your store does when it loses a quorum.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'GET / PUT / DELETE on a hot path' },
			{ id: 'router', label: 'Partition router', role: 'service', partition: 1, note: 'Hashes the key to a range and a node; consistent hashing' },
			{ id: 'node', label: 'Storage node', role: 'service', partition: 2, responsibilities: ['Own a key range', 'Replicate the write to peers'] },
			{ id: 'store', label: 'On-disk store', role: 'store', partition: 2, note: 'LSM or B-tree, the value as opaque bytes' },
			{ id: 'replica', label: 'Replica', role: 'store', partition: 2, note: 'A copy of the range, for reads and failover' },
			{ id: 'ring', label: 'Hash ring', role: 'store', partition: 2, note: 'Adding a node moves only its share of keys' },
			{ id: 'quorum', label: 'Quorum', role: 'service', partition: 3, note: 'Read and write quorums set the consistency and the latency' },
			{ id: 'tombstones', label: 'Tombstones', role: 'store', partition: 3, note: 'Deletes marked, then compaction reclaims them' },
			{ id: 'gc', label: 'Compaction', role: 'service', partition: 3, note: 'Merges levels and drops tombstones' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'p99 latency, hot key, quorum loss, tombstone count' },
			{ id: 'schema', label: 'GET user:42 -> value or not found\nkey -> opaque value, no schema, no joins', role: 'store', annotation: true, beside: 'store', partition: 2 },
		],
		edges: [
			{ from: 'client', to: 'router', label: 'get / put key', kind: 'request' },
			{ from: 'router', to: 'node', label: 'route by hash', kind: 'request' },
			{ from: 'node', to: 'store', label: 'read / write', kind: 'write' },
			{ from: 'store', to: 'node', label: 'value or not found', kind: 'response' },
			{ from: 'node', to: 'replica', label: 'replicate', kind: 'async' },
			{ from: 'node', to: 'quorum', label: 'await peers', kind: 'request' },
			{ from: 'store', to: 'gc', label: 'old files and tombstones', kind: 'async' },
			{ from: 'node', to: 'metrics', label: 'latency and hot key', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Amazon DynamoDB, Redis, Riak, etcd, Cloudflare KV, and Aerospike. It backs sessions, carts, profiles, and the small fast lookups a service makes on a hot path.',
		explainInFive: [
			'A key-value store maps a key to an opaque value, with no schema and no joins.',
			'It shards by key, so capacity and throughput scale by adding nodes.',
			'Each shard is replicated, so a lost node is not a lost slice of the data.',
			'A quorum read and write give strong consistency; a single-node read is faster but can be stale.',
			'The hard parts are a hot key, a lost quorum, and tombstones left by deletes.',
		],
		productionFailure:
			'A single hot key takes most of the writes, lands on one node, and that node saturates while the rest of the cluster sits idle.',
		why: [
			'The key is the whole design. It decides the partition and the node, so a key with spread makes the cluster scale and a key that clusters or is monotonic sends every write to one node, whatever the hash function.',
			"No schema and no joins is a deliberate subtraction. The value is opaque bytes, which is what lets the store shard to hundreds of nodes and answer under a millisecond, at the cost that every relation and every index the database gave you is now the application's problem.",
			'Consistency is a dial, not a property. A single-node read is fast and can be stale, a quorum read and write are strongly consistent and slower, and Dynamo and DynamoDB made that read and write quorum setting a first-class part of the design.',
			"Replication turns one node's failure into a failover rather than a lost range, which is why a write goes to a set of peers and not just the owner. A partition that loses its quorum stops taking writes to stay consistent, and that refusal is the trade.",
			'Deletes leave tombstones, and tombstones cost until compaction. A delete-heavy workload writes a marker that every read has to consider, so compaction lag is a performance problem that looks like a storage problem.',
		],
	},
};

export const wideColumnStore: Design = {
	id: 'wide-column-store',
	slug: 'wide-column-store',
	title: 'How a wide-column store works',
	lede: 'Stores rows keyed by a partition key and clustering columns, tuned for huge write volume and time-ordered data.',
	modules: ['37', '38', '46'],
	kind: 'component',
	domain: 'Storage and files',
	difficulty: 'senior',
	components: [],
	patterns: ['lsm-vs-btree', 'partitioning', 'replication', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Writes keyed rows' },
			{
				id: 'node',
				label: 'Storage node',
				role: 'service',
				partition: 1,
				note: 'Owns a token range',
			},
			{
				id: 'memtable',
				label: 'Memtable',
				role: 'store',
				partition: 2,
				note: 'In-memory write buffer',
			},
			{
				id: 'sstable',
				label: 'Sorted files',
				role: 'store',
				partition: 2,
				responsibilities: ['immutable, sorted by key', 'compacted in the background'],
			},
			{
				id: 'replica',
				label: 'Replica',
				role: 'store',
				partition: 2,
				note: 'Another node, same range',
			},
		],
		edges: [
			{ from: 'client', to: 'node', label: 'write row', kind: 'write' },
			{ from: 'node', to: 'memtable', label: 'append', kind: 'write' },
			{ from: 'memtable', to: 'sstable', label: 'flush when full', kind: 'async' },
			{ from: 'node', to: 'replica', label: 'replicate', kind: 'async' },
			{ from: 'sstable', to: 'node', label: 'read the range', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A wide-column store keeps rows under a partition key, and inside a partition, rows sorted by clustering columns, often a timestamp. It is built for a write-heavy, time-ordered workload: append events, read a range for one key, and never need a join.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'It is a distributed hash table with a sorted storage engine. A partition key is hashed to a node, writes go to an in-memory table and then flush to immutable sorted files, and the files are merged in the background, an LSM tree. Each partition is replicated, and a read merges the memory table and the files.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes come from the data model, which you must choose up front. A partition key with low cardinality puts every write on one node, and an unbounded partition grows a single row too large. Reads are fast only when they name the partition key, because a scan across partitions reads every node. Pick a high-cardinality key, bound partition size, and model the query before the table.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Writes a row with a partition key' },
			{ id: 'node', label: 'Coordinator node', role: 'service', partition: 1, note: 'Hashes the partition key to a node and a replica set' },
			{ id: 'topology', label: 'Token ring', role: 'service', partition: 2, note: 'Partition key hashed to a token range on the ring' },
			{ id: 'memtable', label: 'Memtable', role: 'store', partition: 2, note: 'In-memory write buffer, appended to' },
			{ id: 'commitlog', label: 'Commit log', role: 'store', partition: 2, note: 'On-disk record for durability before the flush' },
			{ id: 'sstable', label: 'SSTables', role: 'store', partition: 2, note: 'Immutable, sorted files, flushed when memory fills' },
			{ id: 'replica', label: 'Replica set', role: 'store', partition: 2, note: 'The same partition on more nodes, for durability' },
			{ id: 'compaction', label: 'Compaction', role: 'service', partition: 3, note: 'Merges sorted files in the background' },
			{ id: 'read', label: 'Read path', role: 'service', partition: 3, note: "Merges the memtable and the SSTables for a key's range" },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Write rate, compaction backlog, partition size, read latency' },
			{ id: 'schema', label: 'partition key -> node\nclustering column -> sort inside the partition', role: 'store', annotation: true, beside: 'sstable', partition: 2 },
		],
		edges: [
			{ from: 'client', to: 'node', label: 'write row', kind: 'write' },
			{ from: 'client', to: 'node', label: 'read a range', kind: 'read' },
			{ from: 'node', to: 'topology', label: 'hash the partition key', kind: 'request' },
			{ from: 'node', to: 'memtable', label: 'append', kind: 'write' },
			{ from: 'node', to: 'commitlog', label: 'record for durability', kind: 'write' },
			{ from: 'memtable', to: 'sstable', label: 'flush when full', kind: 'async' },
			{ from: 'node', to: 'replica', label: 'replicate', kind: 'async' },
			{ from: 'sstable', to: 'compaction', label: 'merge', kind: 'async' },
			{ from: 'node', to: 'read', label: 'merge memory and files', kind: 'read' },
			{ from: 'read', to: 'sstable', label: 'scan sorted files', kind: 'read' },
			{ from: 'node', to: 'metrics', label: 'compaction backlog', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Apache Cassandra, ScyllaDB, HBase, and Google Bigtable. It stores time-series events, messages, and activity data at a write volume a single relational node cannot take.',
		explainInFive: [
			'A wide-column store keeps rows under a partition key, sorted inside by clustering columns.',
			'A partition key is hashed to one node, so writes spread across the cluster.',
			'Writes land in memory and flush to immutable sorted files, merged as an LSM tree.',
			'Each partition is replicated, so a node loss does not lose its slice.',
			'The hard parts are a low-cardinality key, an unbounded partition, and a read that does not name the key.',
		],
		productionFailure:
			'A partition key with low cardinality sends an entire application to one node and one partition, which grows until it is unreadable.',
		why: [
			'The data model is the design, and you choose it before the table. A partition key with low cardinality puts every write on one node, and a partition that grows unbounded turns one key into a hot spot compaction cannot save, so the key is a design decision, not a detail.',
			'Writes append to memory and flush to immutable sorted files, with no read-modify-write, which is what makes the write volume high. That is the LSM tree, and it is why the store takes a write rate a single relational node cannot.',
			'A read that names the partition key reads one node, and a read that does not scans the cluster. Cassandra, Bigtable, and ScyllaDB all pay that cost, so modelling the query before the table is the discipline the store demands.',
			'Clustering columns inside a partition are what make a time-ordered range cheap. Rows sorted by a timestamp mean a range is a sequential scan of one partition, which is the shape of an event stream or a message history.',
			'Replication and a bound on partition size are the two guardrails. Each partition lives on several nodes so a loss is a copy and not a range, and a deliberate size cap keeps compaction and repair from falling behind.',
		],
	},
};

export const documentStore: Design = {
	id: 'document-store',
	slug: 'document-store',
	title: 'How a document store works',
	lede: 'Stores self-contained JSON-like documents queried by field, fitting nested data without joins.',
	modules: ['37', '46', '34'],
	kind: 'component',
	domain: 'Storage and files',
	difficulty: 'mid',
	components: [],
	patterns: ['partitioning', 'replication', 'materialized-views'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Reads / writes a document' },
			{
				id: 'node',
				label: 'Router',
				role: 'service',
				partition: 1,
				note: 'Routes by shard key',
			},
			{
				id: 'docs',
				label: 'Document store',
				role: 'store',
				partition: 2,
				responsibilities: ['documents by key', 'nested fields and arrays'],
			},
			{
				id: 'index',
				label: 'Secondary index',
				role: 'store',
				partition: 2,
				note: 'Look up by any indexed field',
			},
			{
				id: 'replica',
				label: 'Replica set',
				role: 'store',
				partition: 2,
				note: 'A copy of each shard',
			},
			{
				id: 'model',
				label: 'a document',
				role: 'store',
				annotation: true,
				beside: 'docs',
				note: 'fields and nested arrays',
			},
		],
		edges: [
			{ from: 'app', to: 'node', label: 'find / update', kind: 'request' },
			{ from: 'node', to: 'docs', label: 'read / write', kind: 'write' },
			{ from: 'docs', to: 'node', label: 'document', kind: 'response' },
			{ from: 'node', to: 'index', label: 'lookup by field', kind: 'read' },
			{ from: 'node', to: 'replica', label: 'replicate', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A document store keeps each record as one self-contained document, like JSON, with nested fields and arrays. You read and write the whole document, which fits evolving data and an API object, and avoids a join.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'It shards by a shard key, replicates each shard as a replica set, and lets you index any field so a query does not scan. Because the document is the unit, a relation that is free in SQL becomes a choice: embed the child in the parent, or keep a reference and read it with a second query.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are unbounded document growth, a shard key that cannot split, and an unindexed query. An array that grows without limit makes the document, and every write to it, more expensive. A monotonically increasing shard key sends every insert to one shard. A query on an unindexed field scans every document. Cap the arrays, pick a spread shard key, and index the fields you query.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Reads and writes a whole document' },
			{ id: 'router', label: 'Router', role: 'service', partition: 1, note: 'Hashes the shard key to a shard' },
			{ id: 'node', label: 'Shard', role: 'service', partition: 2, responsibilities: ['Own a slice of the documents', 'Serve reads and writes for it'] },
			{ id: 'docs', label: 'Document collection', role: 'store', partition: 2, note: 'Documents by key, nested fields and arrays' },
			{ id: 'index', label: 'Secondary indexes', role: 'store', partition: 2, note: 'Look up a document by any indexed field' },
			{ id: 'shardkey', label: 'Shard key', role: 'service', partition: 2, note: 'A field with spread, so inserts do not all land on one shard' },
			{ id: 'replica', label: 'Replica set', role: 'store', partition: 3, note: 'A copy of each shard, for reads and failover' },
			{ id: 'embed', label: 'Embed or reference', role: 'service', partition: 3, note: 'A relation is an embedded child or a second read' },
			{ id: 'cap', label: 'Size cap', role: 'service', partition: 3, note: 'Bound the arrays and the document, or every write rewrites more' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Query latency, index size, document growth, shard balance' },
			{ id: 'schema', label: 'db.users.find({ tags: "pro" })\n{ _id, name, tags: [...], plan }', role: 'store', annotation: true, beside: 'docs', partition: 2 },
		],
		edges: [
			{ from: 'app', to: 'router', label: 'find / update', kind: 'request' },
			{ from: 'router', to: 'node', label: 'route by shard key', kind: 'request' },
			{ from: 'node', to: 'docs', label: 'read / write the whole document', kind: 'write' },
			{ from: 'docs', to: 'node', label: 'the document', kind: 'response' },
			{ from: 'node', to: 'index', label: 'lookup by field', kind: 'read' },
			{ from: 'index', to: 'node', label: 'matching keys', kind: 'response' },
			{ from: 'node', to: 'replica', label: 'replicate the shard', kind: 'async' },
			{ from: 'node', to: 'embed', label: 'resolve a relation', kind: 'read' },
			{ from: 'docs', to: 'cap', label: 'document size', kind: 'async' },
			{ from: 'node', to: 'metrics', label: 'query latency and growth', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'MongoDB, Google Firestore, CouchDB, and Amazon DocumentDB. It backs catalogs, profiles, and content whose shape changes, where the API object maps to one document.',
		explainInFive: [
			'A document store keeps each record as one self-contained document, like JSON.',
			'You read and write the whole document, with its nested fields and arrays.',
			'It shards by a shard key and replicates each shard as a replica set.',
			'Any field can be indexed, so a query does not have to scan the whole collection.',
			'The hard parts are unbounded document growth, a bad shard key, and an unindexed query.',
		],
		productionFailure:
			"One document's array grows without limit, so every write rewrites a larger and larger document, and writes to that record slow to a crawl.",
		why: [
			'The document is the unit, and every other choice follows. Reading and writing the whole document is what avoids a join for nested data and lets the shape change without a migration, which is exactly the fit for an API object.',
			'Embed or reference is the modelling decision SQL made for you. A child you always read with the parent is embedded, a large or independently changing relation is a reference and a second read, and MongoDB and Firestore both leave that call to the schema.',
			'The shard key decides whether the store scales. A monotonically increasing key such as a timestamp puts every insert on the last shard, so a key with spread is the difference between a cluster and one hot node.',
			'An unindexed query scans every document, which is why the index is a design choice and not a follow-up. The store only answers cheaply from an index you declared, and a field you query without one reads the whole collection.',
			'A document that grows without bound makes every write more expensive, and a document has a size limit. Capping the arrays is why the embed is bounded, and why an unbounded feed becomes its own collection rather than one document.',
		],
	},
};

export const graphDatabase: Design = {
	id: 'graph-database',
	slug: 'graph-database',
	title: 'How a graph database works',
	lede: 'Stores nodes and edges and traverses relationships directly, answering multi-hop queries a join-heavy SQL handles poorly.',
	modules: ['37', '32', '38'],
	kind: 'component',
	domain: 'Storage and files',
	difficulty: 'mid',
	components: [],
	patterns: ['partitioning', 'replication'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Traverse from a node' },
			{
				id: 'engine',
				label: 'Traversal engine',
				role: 'service',
				partition: 1,
				note: 'Plans the walk over edges',
			},
			{
				id: 'adj',
				label: 'Adjacency lists',
				role: 'store',
				partition: 2,
				responsibilities: ['edges per node', 'stored as pointers'],
			},
			{
				id: 'vertex',
				label: 'Node properties',
				role: 'store',
				partition: 2,
				note: 'The fields on each node',
			},
			{
				id: 'replica',
				label: 'Replica',
				role: 'store',
				partition: 2,
				note: 'A copy for reads and failover',
			},
			{
				id: 'model',
				label: 'node -> edges',
				role: 'store',
				annotation: true,
				beside: 'adj',
				note: 'a pointer, not a join',
			},
		],
		edges: [
			{ from: 'app', to: 'engine', label: 'MATCH pattern', kind: 'request' },
			{ from: 'engine', to: 'adj', label: 'walk edges', kind: 'read' },
			{ from: 'adj', to: 'engine', label: 'neighbours', kind: 'response' },
			{ from: 'engine', to: 'vertex', label: 'properties', kind: 'read' },
			{ from: 'engine', to: 'replica', label: 'replicate', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A graph database stores nodes and the edges between them, and it answers a traversal directly: start at a node, follow its edges, and reach the neighbours. A relationship is a stored pointer, not a value to search for in a join.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Each node keeps a list of its edges, so a hop is a pointer follow, not an index scan, and a multi-hop query costs the number of edges it touches, not the size of the table. That is why friends-of-friends or a fraud ring is cheap here and expensive in SQL, where each hop is a join and the join cost grows with the table.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The scaling problem is that a graph is hard to shard: a supernode, a node with millions of edges, and a traversal that crosses shards both hurt. You either replicate the whole graph on every node and scale reads, or partition by node and accept a network hop per cross-partition edge. Watch the supernode, which makes one hop huge, and an unbounded traversal that explodes.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Names a start node and a path shape' },
			{ id: 'engine', label: 'Traversal engine', role: 'service', partition: 1, responsibilities: ['Plan the walk over edges', 'Read adjacency lists one hop at a time'] },
			{ id: 'adj', label: 'Adjacency lists', role: 'store', partition: 2, note: 'Edges stored on the node, as pointers' },
			{ id: 'props', label: 'Node and edge properties', role: 'store', partition: 2, note: 'The fields read as the walk goes' },
			{ id: 'cache', label: 'Adjacency cache', role: 'cache', partition: 2, note: 'Hot edge lists kept in memory' },
			{ id: 'replica', label: 'Read replicas', role: 'store', partition: 3, note: 'The graph copied to scale reads, since it does not split cleanly' },
			{ id: 'partition', label: 'Cross-shard hop', role: 'service', partition: 3, note: 'A network hop per edge that leaves a partition' },
			{ id: 'supernode', label: 'Supernode', role: 'service', partition: 3, note: 'A node with millions of edges; one hop fans out to all of them' },
			{ id: 'depth', label: 'Depth bound', role: 'service', partition: 3, note: 'Cap the traversal so it cannot explode' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Traversal depth, fan-out, supernode size, hop latency' },
			{ id: 'schema', label: '(a)-[:FOLLOWS]->(b)-[:FOLLOWS]->(c)\neach hop is a stored pointer, not a join', role: 'store', annotation: true, beside: 'adj', partition: 2 },
		],
		edges: [
			{ from: 'app', to: 'engine', label: 'MATCH pattern', kind: 'request' },
			{ from: 'engine', to: 'adj', label: 'walk edges', kind: 'read' },
			{ from: 'adj', to: 'engine', label: 'neighbours', kind: 'response' },
			{ from: 'engine', to: 'props', label: 'read properties', kind: 'read' },
			{ from: 'engine', to: 'cache', label: 'hot edge lists', kind: 'read' },
			{ from: 'engine', to: 'replica', label: 'read from a copy', kind: 'read' },
			{ from: 'engine', to: 'partition', label: 'cross-shard edge', kind: 'request' },
			{ from: 'adj', to: 'supernode', label: 'one node, a huge edge list', kind: 'async' },
			{ from: 'engine', to: 'depth', label: 'bound the walk', kind: 'request' },
			{ from: 'engine', to: 'metrics', label: 'hops and fan-out', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Neo4j, Amazon Neptune, JanusGraph, and TigerGraph, plus Postgres with a recursive query for a small graph. It powers recommendations, fraud rings, and access graphs where the relationships are the question.',
		explainInFive: [
			'A graph database stores nodes and the edges between them.',
			'It answers a traversal by following a stored pointer from one node to its neighbours.',
			'A multi-hop query costs the edges it touches, not the size of the whole table.',
			'A join-heavy SQL database pays a join per hop, which grows with the table.',
			'The hard parts are sharding the graph and a supernode whose edge list is enormous.',
		],
		productionFailure:
			'A single supernode with millions of edges makes one traversal step fan out to millions of neighbours, and the query that was a millisecond times out.',
		why: [
			"The pointer is the design. A relationship is stored on the node, so a hop is a lookup in the node's own adjacency list, not a probe into a global index, and the cost of a traversal tracks the edges it touches instead of the size of the table.",
			'That is why a few hops are cheap here and expensive in SQL. Each SQL hop is a join, and the join cost grows with the table, so a friends-of-friends or a fraud-ring query that is milliseconds in Neo4j times out against a relational plan.',
			'The graph does not shard cleanly, and that shapes the whole system. Either the graph is replicated on every node and reads scale, at the cost of the write set, or it is partitioned by node and every edge that crosses a cut pays a network hop.',
			'A supernode is the failure that finds you. A single account with millions of edges makes one hop fan out to millions of neighbours, so a cheap-looking traversal explodes on the node everyone follows.',
			'Capping the traversal depth is the guardrail. On a connected graph a two-hop can already reach most of it, so a depth bound and a limit keep a query from walking the whole graph by accident.',
		],
	},
};

export const searchIndex: Design = {
	id: 'search-index',
	slug: 'search-index',
	title: 'How a search index works',
	lede: 'An inverted index from terms to documents, with ranking, powering full-text and faceted search a relational LIKE cannot do at scale.',
	modules: ['37', '32', '46'],
	kind: 'component',
	domain: 'Search and discovery',
	difficulty: 'senior',
	components: [],
	patterns: ['partitioning', 'replication', 'materialized-views', 'read-replicas'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Sends query terms' },
			{
				id: 'coordinator',
				label: 'Query coordinator',
				role: 'service',
				partition: 1,
				note: 'Scatters to shards, merges the top',
			},
			{
				id: 'shard',
				label: 'Index shard',
				role: 'service',
				partition: 1,
				note: 'One partition of the index',
			},
			{
				id: 'inverted',
				label: 'Inverted index',
				role: 'store',
				partition: 2,
				responsibilities: ['term to postings', 'positions for phrases'],
			},
			{
				id: 'docs',
				label: 'Stored fields',
				role: 'store',
				partition: 2,
				note: 'The document fields, for the result',
			},
			{
				id: 'model',
				label: 'term -> documents',
				role: 'store',
				annotation: true,
				beside: 'inverted',
				note: 'ranked by a score',
			},
		],
		edges: [
			{ from: 'app', to: 'coordinator', label: 'query', kind: 'request' },
			{ from: 'coordinator', to: 'shard', label: 'query each shard', kind: 'request' },
			{ from: 'shard', to: 'inverted', label: 'lookup term', kind: 'read' },
			{ from: 'inverted', to: 'shard', label: 'postings, ranked', kind: 'response' },
			{ from: 'shard', to: 'docs', label: 'fetch stored fields', kind: 'read' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A search index maps terms to the documents that contain them. A query looks up each term, intersects the lists, ranks the matches, and returns the top of them, which is why a keyword search is fast where a table scan is not.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The structure is an inverted index: for each term, an ordered list of the documents with that term, plus positions for phrase and proximity queries. The text is analyzed first, lowercased and stemmed, so a search for running matches a document that says runs. Ranking uses a score such as TF-IDF or BM25, which weighs a rare term higher than a common one.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The hard parts are keeping the index in sync and making a query cheap. Indexing is near real time, not instant, so a fresh document becomes searchable a moment later, after a refresh and a merge. A query across many shards scatters and gathers, and deep pagination is expensive, so prefer a search-after cursor over a large offset. Feed the index from change data capture, not a dual write.',
		},
	],
	finalGraph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Sends query terms and filters' },
			{ id: 'coordinator', label: 'Query coordinator', role: 'service', partition: 1, responsibilities: ['Scatter the query to every shard', 'Merge the shard tops into one ranked list'] },
			{ id: 'analyzer', label: 'Analyzer', role: 'service', partition: 1, note: 'Lowercase and stem text before it is indexed' },
			{ id: 'shard', label: 'Index shard', role: 'service', partition: 2, note: 'One partition of the index' },
			{ id: 'inverted', label: 'Inverted index', role: 'store', partition: 2, note: 'Term to postings, with positions for phrases' },
			{ id: 'fields', label: 'Stored fields', role: 'store', partition: 3, note: 'The document fields returned on the final page' },
			{ id: 'refresh', label: 'Refresh and merge', role: 'service', partition: 3, note: 'Near real time: a fresh document appears a moment later' },
			{ id: 'sync', label: 'Index feed', role: 'service', partition: 3, note: 'Change data capture, not a dual write', design: 'change-data-capture' },
			{ id: 'metrics', label: 'Operational surface', role: 'store', partition: 4, note: 'Query latency, heap, segment count, indexing lag' },
			{ id: 'schema', label: 'term -> ordered postings list\nranked by a score such as BM25', role: 'store', annotation: true, beside: 'inverted', partition: 2 },
		],
		edges: [
			{ from: 'app', to: 'coordinator', label: 'query terms and filters', kind: 'request' },
			{ from: 'coordinator', to: 'shard', label: 'query every shard', kind: 'request' },
			{ from: 'shard', to: 'inverted', label: 'lookup terms', kind: 'read' },
			{ from: 'inverted', to: 'shard', label: 'postings, ranked', kind: 'response' },
			{ from: 'shard', to: 'fields', label: 'fetch stored fields', kind: 'read' },
			{ from: 'analyzer', to: 'inverted', label: 'analyzed tokens', kind: 'write' },
			{ from: 'sync', to: 'analyzer', label: 'new documents', kind: 'write' },
			{ from: 'refresh', to: 'inverted', label: 'make searchable', kind: 'async' },
			{ from: 'shard', to: 'metrics', label: 'latency and heap', kind: 'async' },
		],
	},
	anchors: {
		whereItRuns:
			'Elasticsearch, OpenSearch, Apache Solr, and Meilisearch. It powers site search, faceted filters, log search, and the retrieval step of a search engine.',
		explainInFive: [
			'A search index maps each term to the documents that contain it.',
			'A query looks up the terms, intersects the lists, and ranks the matches.',
			'The text is analyzed first, so a search matches a stemmed form and not just the exact word.',
			'Ranking weighs a rare term higher than a common one, so the best match comes first.',
			'The hard parts are keeping the index in sync and keeping a deep query cheap.',
		],
		productionFailure:
			'A deep page request asks each shard for a huge offset, every shard sorts its whole match set, and the query fails when the heap fills.',
		why: [
			'The inverted index is the design. One entry per term and an ordered postings list turn a keyword search into a set of lookups, which is why it is fast where a LIKE across a table is not.',
			'Text is analyzed before it is indexed, lowercased and stemmed, so running matches runs and a phrase query needs the stored positions. Skipping the analyzer is the difference between a search and a string compare.',
			'Ranking is what makes the result usable. A rare term weighs more than a common one under TF-IDF or BM25, so the best match sorts first instead of the most recent or the longest document.',
			'Indexing is near real time, not instant, so a fresh document becomes searchable a moment later, after a refresh and a merge. The sync path is why a search index is fed from change data capture rather than a second write in the application.',
			'A deep offset is the query that bites. Every shard sorts its whole match set to return page ten thousand, so a search-after cursor replaces the offset, and the heap that fills is the query failing under load.',
		],
	},
};

export const objectStore: Design = {
	id: 'object-store-component',
	slug: 'object-store-component',
	title: 'How an object store works',
	lede: 'Stores immutable blobs under a key, reached over HTTP, durable and cheap, with no database in the path.',
	modules: ['08', '51', '46'],
	kind: 'component',
	domain: 'Storage and files',
	difficulty: 'mid',
	components: [],
	patterns: ['multi-region', 'failover', 'replication'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Client', role: 'client', partition: 0, note: 'PUT / GET object' },
			{
				id: 'gateway',
				label: 'Front end',
				role: 'service',
				partition: 1,
				note: 'Authenticates, routes to a bucket',
			},
			{
				id: 'meta',
				label: 'Metadata',
				role: 'store',
				partition: 2,
				responsibilities: ['key to location', 'version and checksum'],
			},
			{
				id: 'data',
				label: 'Object data',
				role: 'store',
				partition: 2,
				note: 'Chunks of bytes on disk',
			},
			{
				id: 'replica',
				label: 'Copies',
				role: 'store',
				partition: 2,
				note: 'Across zones or regions',
			},
		],
		edges: [
			{ from: 'app', to: 'gateway', label: 'HTTP PUT', kind: 'write' },
			{ from: 'gateway', to: 'meta', label: 'write key', kind: 'write' },
			{ from: 'gateway', to: 'data', label: 'store bytes', kind: 'write' },
			{ from: 'gateway', to: 'replica', label: 'copy', kind: 'async' },
			{ from: 'meta', to: 'gateway', label: 'location', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'An object store keeps blobs of bytes under a key and serves them over plain HTTP. There is no directory, no in-place edit, and no query: you write a whole object, read a whole object, and delete one. It is the cheapest and most durable place to keep files, images, and video.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The key space is flat and the objects are immutable, so an object is written once under a new key and never edited in place. Durability comes from copying each object across several machines and zones, and a version id names one write. A large object is uploaded in parts, and reads can be served through a CDN. It is reached with HTTP, so any language can use it.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are consistency, cost, and the listing operation. A read after a write is strongly consistent now on the big clouds, but a listing can lag, so do not build a system where a list drives correctness. You pay for storage, requests, and egress, and egress is the surprise, so serve through a CDN. A bucket with no lifecycle rule grows forever, so set a rule to expire or tier old objects.',
		},
	],
	anchors: {
		whereItRuns:
			'Amazon S3, Cloudflare R2, Google Cloud Storage, Azure Blob Storage, and MinIO. It stores images, video, backups, logs, and the files a data lake reads.',
		explainInFive: [
			'An object store keeps blobs of bytes under a key and serves them over HTTP.',
			'Objects are immutable, so you write a whole object and never edit it in place.',
			'Durability comes from copying each object across machines and zones.',
			'It scales to almost unlimited size, and it is the cheapest place for large files.',
			'The hard parts are egress cost, a listing that can lag, and a bucket that grows forever.',
		],
		productionFailure:
			'Requests read an object straight from the bucket, egress costs climb with traffic, and the bill grows faster than the user base.',
	},
};

export const cdn: Design = {
	id: 'cdn',
	slug: 'cdn',
	title: 'How a CDN works',
	lede: 'A global network of edge caches that serves static and cached content near the user, cutting latency and origin load.',
	modules: ['12', '44', '51'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['caching-strategies', 'cache-invalidation', 'multi-region'],
	graph: {
		nodes: [
			{ id: 'user', label: 'User', role: 'client', partition: 0, note: 'GET /asset' },
			{
				id: 'edge',
				label: 'Edge cache',
				role: 'cache',
				partition: 1,
				note: 'Nearest point of presence',
			},
			{
				id: 'origin',
				label: 'Origin',
				role: 'service',
				partition: 2,
				note: 'The source of truth',
			},
			{
				id: 'storage',
				label: 'Origin files',
				role: 'store',
				partition: 2,
				note: 'Bucket or app server',
			},
		],
		edges: [
			{ from: 'user', to: 'edge', label: 'GET asset', kind: 'request' },
			{ from: 'edge', to: 'origin', label: 'miss, fetch', kind: 'request' },
			{ from: 'origin', to: 'storage', label: 'read', kind: 'read' },
			{ from: 'origin', to: 'edge', label: 'fill cache', kind: 'response' },
			{ from: 'edge', to: 'user', label: 'cached copy', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A CDN is a network of cache servers around the world, so a request for an asset is answered by a server near the user instead of one far away. That cuts latency, and it takes load off the origin, because most requests never reach it.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The asset is cached at an edge point of presence, keyed by URL and by the headers you include in the cache key. A pull CDN fills its cache on the first miss; a push CDN uploads the asset ahead of time. Whether to cache is a rule: a TTL, a cache key, and an exclusion for a private or personalized response.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The hard part is invalidation and the cache key. A versioned URL, app.abc123.js, makes a new deploy a new key, so no purge is needed; a shared URL needs a purge, which is slow and global. A cache key that omits a header the response varies on serves the wrong bytes, and one that includes a per-user header makes every request a miss. Set a long TTL with a versioned URL, and keep the cache key small.',
		},
	],
	anchors: {
		whereItRuns:
			'Cloudflare CDN, Amazon CloudFront, Fastly, Akamai, and Google Cloud CDN. It serves static assets, images, video, and any cacheable API response.',
		explainInFive: [
			'A CDN is a network of cache servers placed around the world.',
			'A request is answered by the edge server nearest the user, not the origin.',
			'That cuts latency and takes most of the read load off the origin.',
			'The asset is cached by URL and by the headers in the cache key.',
			'The hard part is invalidation: a versioned URL avoids a purge, a shared one needs it.',
		],
		productionFailure:
			'The cache key omits a header the response varies on, so a cached response for one user is served to everyone, leaking data across users.',
	},
};

export const loadBalancer: Design = {
	id: 'load-balancer',
	slug: 'load-balancer',
	title: 'How a load balancer works',
	lede: 'Spreads incoming connections across a pool of healthy servers, adding capacity and health-based failover.',
	modules: ['12', '45', '41'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'entry',
	components: [],
	patterns: ['retry-and-backoff', 'timeouts', 'failover', 'bulkhead'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Opens a connection' },
			{
				id: 'lb',
				label: 'Load balancer',
				role: 'service',
				partition: 1,
				note: 'Picks a backend, health-checks the pool',
			},
			{
				id: 'server',
				label: 'Backend server',
				role: 'service',
				partition: 2,
				note: 'One of many in the pool',
			},
			{
				id: 'health',
				label: 'Health state',
				role: 'store',
				partition: 2,
				note: 'Which backends are up',
			},
		],
		edges: [
			{ from: 'client', to: 'lb', label: 'TCP / HTTPS', kind: 'request' },
			{ from: 'lb', to: 'server', label: 'forward', kind: 'request' },
			{ from: 'server', to: 'lb', label: 'response', kind: 'response' },
			{ from: 'lb', to: 'health', label: 'probe', kind: 'read' },
			{ from: 'lb', to: 'client', label: 'response', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A load balancer sits in front of a pool of servers and sends each new connection to one of them, so no single server is a bottleneck and traffic spreads as you add servers. It also health-checks the pool and stops sending to a server that fails.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'It picks a backend by a policy: round robin, least connections, or a hash of the client so a session sticks. A layer 4 balancer forwards packets by address and port; a layer 7 balancer reads the request and can route by path or host. The health check turns a failed server into a failover, so long as the check tests the real dependency.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are a health check that passes on a broken server, a balancer that becomes the single point of failure, and connection reuse that hides a bad node. A shallow check, is the port open, says yes to a server whose database is down, so probe the real path. Run the balancer in more than one place, and drain a node before removing it, so in-flight requests finish.',
		},
	],
	anchors: {
		whereItRuns:
			'AWS ALB and NLB, NGINX, HAProxy, Envoy, and Cloudflare Load Balancing. It fronts almost every web service, often behind managed DNS and a CDN.',
		explainInFive: [
			'A load balancer sends each new connection to one server in a pool.',
			'It spreads traffic so no one server is a bottleneck, and adds capacity as you add servers.',
			'It health-checks the pool and stops sending to a server that fails.',
			'It picks a backend by a policy, such as round robin or least connections.',
			'The hard parts are a shallow health check, a single balancer, and reusing a dead connection.',
		],
		productionFailure:
			'A health check only tests that the port is open, so the balancer keeps routing to a server whose database connection is dead, and every request it gets fails.',
	},
};

export const apiGateway: Design = {
	id: 'api-gateway',
	slug: 'api-gateway',
	title: 'How an API gateway works',
	lede: 'The single entry point that routes, authenticates, rate limits, and composes APIs, so services do not each reimplement the same concerns.',
	modules: ['40', '12', '45'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['rate-limiting', 'circuit-breaker', 'timeouts', 'canary-deployment'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'HTTPS request' },
			{
				id: 'gateway',
				label: 'API gateway',
				role: 'service',
				partition: 1,
				note: 'Terminates TLS, routes, checks the token',
			},
			{
				id: 'idp',
				label: 'Identity provider',
				role: 'external',
				partition: 1,
				note: 'Issues and verifies tokens',
			},
			{
				id: 'service',
				label: 'Backend service',
				role: 'service',
				partition: 2,
				note: 'Handles the routed request',
			},
		],
		edges: [
			{ from: 'client', to: 'gateway', label: 'HTTPS', kind: 'request' },
			{ from: 'gateway', to: 'idp', label: 'verify token', kind: 'request' },
			{ from: 'gateway', to: 'service', label: 'route to service', kind: 'request' },
			{ from: 'service', to: 'gateway', label: 'response', kind: 'response' },
			{ from: 'gateway', to: 'client', label: 'response', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'An API gateway is the one door into a set of services. A request arrives, the gateway knows which service should handle it, checks that the caller is allowed, and forwards it. Every service behind it can then assume the token was checked and the route was decided.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'It centralizes the cross-cutting concerns a service would otherwise repeat: TLS termination, authentication, rate limiting, quota, request validation, versioning, and response caching. It can also compose several services into one response, so a mobile client makes one call instead of ten, and it routes by path, host, or header.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are the gateway as a bottleneck, a timeout budget with no owner, and a retry loop. Every request crosses it, so it scales horizontally and holds no session state. It must set a timeout shorter than the client and pass a trace id so a slow service is found, and it must not retry a non-idempotent call. A canary or blue-green switch at the gateway sends a slice of traffic to a new version.',
		},
	],
	anchors: {
		whereItRuns:
			'Kong, AWS API Gateway, Apigee, NGINX, Envoy, and Cloudflare API Shield. It fronts microservices and public APIs, and it is where quotas and API keys are enforced.',
		explainInFive: [
			'An API gateway is the single entry point in front of a set of services.',
			'It routes a request to the service that should handle it.',
			'It centralizes TLS, authentication, rate limiting, and validation.',
			'Each service behind it assumes the caller was already checked.',
			'The hard parts are the gateway as a bottleneck and a retry that runs twice.',
		],
		productionFailure:
			'The gateway retries a timed-out request that already changed state downstream, so the payment is charged twice.',
	},
};

export const rateLimiterComponent: Design = {
	id: 'rate-limiter-component',
	slug: 'rate-limiter-component',
	title: 'How a rate limiter works',
	lede: 'Caps how many requests a client may make in a window, protecting shared resources and enforcing fair use.',
	modules: ['40', '38', '41'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: ['distributed-cache-component'],
	patterns: ['rate-limiting', 'hot-keys', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Sends a request' },
			{
				id: 'gateway',
				label: 'Gateway',
				role: 'service',
				partition: 1,
				note: 'Asks the limiter before handling',
			},
			{
				id: 'limiter',
				label: 'Rate limiter',
				role: 'service',
				partition: 1,
				note: 'Checks the rule for this key',
			},
			{
				id: 'counter',
				label: 'Shared counter',
				role: 'cache',
				partition: 2,
				responsibilities: ['tokens and timestamps', 'shared across instances'],
			},
			{
				id: 'model',
				label: 'key -> budget',
				role: 'store',
				annotation: true,
				beside: 'counter',
				note: 'tokens in a window',
			},
		],
		edges: [
			{ from: 'client', to: 'gateway', label: 'request', kind: 'request' },
			{ from: 'gateway', to: 'limiter', label: 'allow?', kind: 'request' },
			{ from: 'limiter', to: 'counter', label: 'atomic incr', kind: 'write' },
			{ from: 'counter', to: 'limiter', label: 'tokens left', kind: 'response' },
			{ from: 'limiter', to: 'gateway', label: 'allow or 429', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A rate limiter caps how many requests a client may make in a window. It counts them against a rule, and when the budget is spent it returns 429 too many requests, so a burst cannot take the system down or abuse a shared resource.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The counters must be shared, because the requests land on many servers. A token bucket refills at a rate and allows a burst up to the bucket size; a fixed window is simple but allows a double burst across the boundary; a sliding window log is exact and memory heavy. The counter lives in a fast shared store, usually Redis, updated by an atomic increment or a small script.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are the shared counter and the boundary. One hot key, a client or a route everyone shares, concentrates on one shard; a script that does read-modify-write in three round trips races; and a limiter that fails closed on a Redis outage takes the whole API down. Fail open or closed by policy, use one atomic operation per check, and match the key and window to the abuse you are stopping.',
		},
	],
	anchors: {
		whereItRuns:
			'Redis with a token bucket, Cloudflare Rate Limiting, Envoy, AWS API Gateway usage plans, and NGINX limit_req. It runs in the API gateway or at the edge, in front of the service it protects.',
		explainInFive: [
			'A rate limiter caps how many requests a client may make in a window.',
			'It counts the requests against a rule and returns 429 when the budget is spent.',
			'The counters are shared across servers, usually in a fast in-memory store.',
			'A token bucket refills at a rate and allows a burst up to its size.',
			'The hard parts are one hot key and a limiter that fails closed on an outage.',
		],
		productionFailure:
			'The limiter is three round trips to the shared store per request, the check itself becomes the slow path, and under load it saturates the store and slows every caller.',
	},
};

export const coordinationService: Design = {
	id: 'coordination-service',
	slug: 'coordination-service',
	title: 'How a coordination service works',
	lede: 'A small, strongly consistent cluster holding membership, configuration, and election, the basis for consensus.',
	modules: ['38', '46', '41'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['consensus', 'leader-election', 'quorums'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Read, write, or watch a key' },
			{
				id: 'node',
				label: 'Member node',
				role: 'service',
				partition: 1,
				note: 'An odd-numbered cluster, one is the leader',
			},
			{
				id: 'log',
				label: 'Replicated log',
				role: 'store',
				partition: 2,
				responsibilities: ['ordered writes', 'agreed by a majority'],
			},
			{
				id: 'state',
				label: 'Key tree',
				role: 'store',
				partition: 2,
				note: 'Membership, config, locks',
			},
			{
				id: 'watch',
				label: 'Watches',
				role: 'store',
				partition: 2,
				note: 'Notify a client on a change',
			},
		],
		edges: [
			{ from: 'client', to: 'node', label: 'write / read key', kind: 'request' },
			{ from: 'node', to: 'log', label: 'propose', kind: 'write' },
			{ from: 'log', to: 'node', label: 'commit', kind: 'response' },
			{ from: 'node', to: 'state', label: 'apply', kind: 'write' },
			{ from: 'state', to: 'watch', label: 'notify', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A coordination service is a small cluster that agrees on a few facts: who is in the group, which node is the leader, and the current configuration. It holds very little data and serves it consistently, because every other node relies on that agreement.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The agreement is consensus, usually Raft: a write is proposed, the leader appends it to a replicated log, a majority of nodes must acknowledge it, and then it is committed and applied to the state. An odd number of nodes, three or five, means a majority survives one or two failures. A client can read a key, write a key, or watch a key and be notified when it changes.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are a lost quorum, a false failure detection, and the temptation to store data here. Lose a majority and the cluster refuses writes to stay consistent, which is correct and also an outage for anything that depends on it. A heartbeat that is too tight declares a healthy node dead and triggers an election. Keep only coordination data here, never the application data.',
		},
	],
	anchors: {
		whereItRuns:
			'ZooKeeper, etcd, and Consul, plus the Kubernetes API server, which is itself an etcd-backed coordination store. It backs leader election, service discovery, and configuration for a fleet.',
		explainInFive: [
			'A coordination service is a small cluster that agrees on a few facts.',
			'It holds membership, the leader, and configuration, and serves them consistently.',
			'Agreement is consensus: a majority acknowledges each write before it commits.',
			'An odd number of nodes means a majority survives a failure.',
			'The hard parts are a lost quorum and the temptation to store real data here.',
		],
		productionFailure:
			'The cluster loses a majority of its nodes, it correctly refuses writes to avoid split brain, and every service that reads its configuration stalls at once.',
	},
};

export const distributedLock: Design = {
	id: 'distributed-lock',
	slug: 'distributed-lock',
	title: 'How a distributed lock works',
	lede: 'A mutex that works across machines, held with a lease and a fencing token, so one worker owns a critical section.',
	modules: ['38', '10', '46'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: ['coordination-service'],
	patterns: ['consensus', 'leader-election', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'worker', label: 'Worker', role: 'client', partition: 0, note: 'Acquire, act, release' },
			{
				id: 'lock',
				label: 'Lock service',
				role: 'service',
				partition: 1,
				note: 'Grants the lock with a lease',
			},
			{
				id: 'store',
				label: 'Lock record',
				role: 'store',
				partition: 2,
				responsibilities: ['owner', 'lease expiry', 'fencing token'],
			},
			{
				id: 'resource',
				label: 'Guarded resource',
				role: 'service',
				partition: 3,
				note: 'Acts only on the current token',
			},
		],
		edges: [
			{ from: 'worker', to: 'lock', label: 'acquire key', kind: 'request' },
			{ from: 'lock', to: 'store', label: 'compare-and-set', kind: 'write' },
			{ from: 'store', to: 'lock', label: 'token or wait', kind: 'response' },
			{ from: 'worker', to: 'resource', label: 'act while holding', kind: 'request' },
			{ from: 'resource', to: 'worker', label: 'check token', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A distributed lock lets one worker across many machines own a critical section, so two workers never do the same job at once. The worker asks for the lock, gets it or waits, does its work, and releases it.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The lock is not a boolean, it is a lease: the holder is given a token with an expiry, so a worker that dies releases the lock when the lease runs out. The service that grants it must be strongly consistent, so a coordination store that uses consensus is the safe home. The token is the key: each grant increments it, so a stale holder cannot act.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The dangerous failure is a paused holder. A worker stops for a garbage-collection pause or a network stall, its lease expires, another worker takes the lock, and then the first wakes and acts too. The fix is a fencing token: the resource refuses any write with a token below the highest it has seen. A lock without fencing is a hope, and Redlock, a lock on a cache with no consensus, cannot give the guarantee.',
		},
	],
	anchors: {
		whereItRuns:
			'etcd, ZooKeeper, Consul, and Chubby, and a lease on Redis (Redlock, with caveats). It guards a cron tick, a singleton consumer, or a resource only one worker may touch.',
		explainInFive: [
			'A distributed lock lets one worker own a critical section across many machines.',
			'It is granted as a lease, so a worker that dies releases it when the lease expires.',
			'The granting service must be strongly consistent, so a consensus store holds it.',
			'Each grant carries a token, so a stale holder is refused when it finally acts.',
			'The hard part is a holder that pauses past its lease and then wakes and writes.',
		],
		productionFailure:
			'A holder pauses past its lease, a second worker acquires the lock, the first wakes and writes anyway, and two writers corrupt the same record.',
	},
};

export const idService: Design = {
	id: 'id-service',
	slug: 'id-service',
	title: 'How a distributed ID service works',
	lede: 'Mints unique, roughly ordered identifiers across many nodes without a central round trip, for sortable keys.',
	modules: ['38', '32', '37'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['consistency-models', 'partitioning', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Asks for an id' },
			{
				id: 'node',
				label: 'ID node',
				role: 'service',
				partition: 1,
				note: 'One of many generators',
			},
			{
				id: 'clock',
				label: 'Timestamp, node, counter',
				role: 'store',
				partition: 2,
				responsibilities: ['64-bit id', 'time-ordered across nodes'],
			},
			{
				id: 'range',
				label: 'Reserved range',
				role: 'store',
				partition: 2,
				note: 'A block of ids, from a shared source',
			},
			{
				id: 'model',
				label: 'time | node | seq',
				role: 'store',
				annotation: true,
				beside: 'clock',
				note: 'the layout of the id',
			},
		],
		edges: [
			{ from: 'client', to: 'node', label: 'next id', kind: 'request' },
			{ from: 'node', to: 'clock', label: 'read time + counter', kind: 'read' },
			{ from: 'clock', to: 'node', label: 'id', kind: 'response' },
			{ from: 'node', to: 'range', label: 'reserve a range', kind: 'write' },
			{ from: 'range', to: 'node', label: 'ids', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A distributed ID service mints identifiers that no other node will mint, without asking a central server for each one. A database auto-increment cannot span many writers, so the id is generated where the write happens and is still unique.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'A common design is Snowflake: a 64-bit id made of a timestamp, a node id, and a per-node counter. The timestamp puts ids in time order, the node id keeps two machines from colliding, and the counter allows more than one id in the same millisecond. A UUID is simpler but random, so it does not sort and it scatters writes when used as a database key.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are the clock and the key. A clock that steps backwards makes a node reissue ids it already used, so the generator must refuse or wait until the clock catches up. A random id as a primary key inserts at random pages, which fragments the index, so a time-ordered id is the reason to bother. A shared counter or range can become the hot spot the design meant to remove.',
		},
	],
	anchors: {
		whereItRuns:
			'Twitter Snowflake, Sonyflake, ULID, and Redis INCR, plus UUIDv7 for a sortable random id. It mints order ids, event ids, and primary keys for a sharded database.',
		explainInFive: [
			'A distributed ID service mints unique ids across many nodes without a central round trip.',
			'A Snowflake id packs a timestamp, a node id, and a counter into 64 bits.',
			'The timestamp makes ids sort by time, which suits a database key.',
			'The node id and counter keep two nodes from minting the same id.',
			'The hard parts are a clock that steps backwards and a random key that scatters writes.',
		],
		productionFailure:
			'A node clock steps backwards after a time sync, the node issues ids it already issued, and two rows collide on the same primary key.',
	},
};

export const scheduler: Design = {
	id: 'scheduler',
	slug: 'scheduler',
	title: 'How a scheduler and orchestrator works',
	lede: 'Places workloads on machines, restarts them, and runs jobs on a schedule, with health checks and rolling updates.',
	modules: ['41', '09', '51'],
	kind: 'component',
	domain: 'Scheduling and jobs',
	difficulty: 'senior',
	components: ['coordination-service'],
	patterns: ['leader-election', 'idempotency', 'retry-and-backoff', 'canary-deployment'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Declares the desired state' },
			{
				id: 'control',
				label: 'Control plane',
				role: 'service',
				partition: 1,
				note: 'Reconciles desired against observed',
			},
			{
				id: 'node',
				label: 'Worker node',
				role: 'service',
				partition: 2,
				responsibilities: ['runs the workload', 'reports health'],
			},
			{
				id: 'state',
				label: 'Desired state',
				role: 'store',
				partition: 2,
				note: 'What should be running',
			},
			{
				id: 'lease',
				label: 'Leader lease',
				role: 'store',
				partition: 2,
				note: 'One active controller',
			},
		],
		edges: [
			{ from: 'client', to: 'control', label: 'apply manifest', kind: 'request' },
			{ from: 'control', to: 'state', label: 'read / write desired', kind: 'write' },
			{ from: 'node', to: 'control', label: 'report observed', kind: 'response' },
			{ from: 'control', to: 'node', label: 'schedule / restart', kind: 'request' },
			{ from: 'control', to: 'lease', label: 'hold leadership', kind: 'write' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A scheduler and orchestrator decides which machine runs each workload and restarts it when it dies. You declare the state you want, ten replicas of a service, and the control plane works to make reality match.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The core loop is reconciliation: read the desired state, read the observed state, and take the action that closes the gap, over and over. One leader runs the control plane, chosen by a lease, so two controllers do not fight. It also runs cron jobs, does a rolling update one instance at a time, and checks each instance with a probe.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are a bad probe, a thundering herd, and a stale declaration. A liveness probe that is too strict restarts a healthy pod in a loop; a readiness probe that is too loose sends traffic to a process not yet warm; and restarting a crash loop across the fleet at once is a stampede. Separate liveness from readiness, add backoff and jitter, and pin versions so a rollback is one field.',
		},
	],
	anchors: {
		whereItRuns:
			'Kubernetes, HashiCorp Nomad, Apache Mesos, Apache Airflow, and Cloudflare Workflows. It runs a fleet of containers and cron jobs and keeps them at the declared count.',
		explainInFive: [
			'A scheduler and orchestrator places each workload on a machine and restarts it if it dies.',
			'You declare the desired state, and the control plane reconciles reality to match.',
			'The loop reads desired and observed state and closes the gap, repeatedly.',
			'One leader runs the control plane, chosen by a lease, so controllers do not fight.',
			'The hard parts are a bad probe, a restart stampede, and a stale declaration.',
		],
		productionFailure:
			'A liveness probe times out under a brief load spike, the orchestrator kills and restarts every affected pod at once, and the restart storm is worse than the spike.',
	},
};

export const workflowEngine: Design = {
	id: 'workflow-engine',
	slug: 'workflow-engine',
	title: 'How a durable workflow engine works',
	lede: 'Runs long, multi-step processes as code that survives crashes and retries, so a business flow needs no hand-rolled state machine.',
	modules: ['38', '41', '34'],
	kind: 'component',
	domain: 'Scheduling and jobs',
	difficulty: 'senior',
	components: ['message-queue'],
	patterns: ['sagas', 'exactly-once', 'idempotency', 'retry-and-backoff'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Start or signal a workflow' },
			{
				id: 'engine',
				label: 'Workflow worker',
				role: 'service',
				partition: 1,
				note: 'Replays history, then runs the next step',
			},
			{
				id: 'history',
				label: 'History',
				role: 'store',
				partition: 2,
				responsibilities: ['every decision and event', 'the source of truth'],
			},
			{
				id: 'activity',
				label: 'Activity',
				role: 'service',
				partition: 2,
				note: 'A side effect, run with retry',
			},
			{
				id: 'model',
				label: 'event -> decision',
				role: 'store',
				annotation: true,
				beside: 'history',
				note: 'replayed to resume',
			},
		],
		edges: [
			{ from: 'client', to: 'engine', label: 'start workflow', kind: 'request' },
			{ from: 'engine', to: 'history', label: 'append event', kind: 'write' },
			{ from: 'history', to: 'engine', label: 'replay', kind: 'response' },
			{ from: 'engine', to: 'activity', label: 'run activity', kind: 'request' },
			{ from: 'activity', to: 'engine', label: 'result', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A workflow engine runs a long process, an order that ships in three days, as ordinary code. It records every step, so if the process crashes it resumes from where it was instead of starting over, and the code reads as a sequence, not a hand-written state machine.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The engine records the workflow history: each decision and each event. On a crash it replays the history, the function runs again from the top, and the recorded decisions short-circuit it to the same point, where it continues. A side effect, a charge or an email, is an activity run outside the replay, with retries. Timers and signals are events, so a workflow can wait a week or wait for a human.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The hard parts are determinism and idempotency. The workflow code must be deterministic, no random and no direct clock or network call, or a replay diverges, so all of that lives in an activity. Activities are retried, so each must be idempotent or carry a key. The history is retained, so a workflow that loops forever accumulates an unbounded log; keep the loop in a child workflow with a fresh history.',
		},
	],
	anchors: {
		whereItRuns:
			'Temporal, AWS Step Functions, Cadence, and Apache Airflow, plus Cloudflare Workflows. It runs order fulfillment, payment settlement, and any multi-step flow that must survive a crash.',
		explainInFive: [
			'A durable workflow engine runs a long process as code that survives a crash.',
			'It records every decision and event in an append-only history.',
			'After a crash it replays the history to resume at the same step.',
			'Side effects are activities, run outside the replay, with retries.',
			'The hard parts are deterministic code and idempotent activities.',
		],
		productionFailure:
			'The workflow code reads the wall clock directly, the replay after a crash takes a different branch, and the process runs a step it had already completed.',
	},
};

export const serviceMesh: Design = {
	id: 'service-mesh',
	slug: 'service-mesh',
	title: 'How a service mesh works',
	lede: 'A sidecar proxy layer that handles service-to-service traffic, mTLS, retries, and telemetry, without changing app code.',
	modules: ['12', '45', '41'],
	kind: 'component',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['circuit-breaker', 'retry-and-backoff', 'timeouts', 'bulkhead', 'canary-deployment'],
	graph: {
		nodes: [
			{ id: 'caller', label: 'Calling service', role: 'client', partition: 0, note: 'Makes a normal call' },
			{
				id: 'sidecarA',
				label: 'Sidecar (caller)',
				role: 'service',
				partition: 1,
				note: 'Applies mTLS, retry, timeout',
			},
			{
				id: 'sidecarB',
				label: 'Sidecar (callee)',
				role: 'service',
				partition: 1,
				note: 'Terminates mTLS, reports telemetry',
			},
			{
				id: 'callee',
				label: 'Called service',
				role: 'service',
				partition: 2,
				note: 'Receives the call',
			},
			{
				id: 'control',
				label: 'Control plane',
				role: 'external',
				partition: 1,
				note: 'Pushes policy and certificates',
			},
		],
		edges: [
			{ from: 'caller', to: 'sidecarA', label: 'call B', kind: 'request' },
			{ from: 'sidecarA', to: 'sidecarB', label: 'mTLS, retry, timeout', kind: 'request' },
			{ from: 'sidecarB', to: 'callee', label: 'forward', kind: 'request' },
			{ from: 'control', to: 'sidecarA', label: 'push policy', kind: 'async' },
			{ from: 'control', to: 'sidecarB', label: 'push certs', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A service mesh puts a small proxy next to every service, and all service-to-service traffic goes through the proxies. That gives one place to encrypt the traffic, retry a failure, set a timeout, and collect latency, without changing the code of any service.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The proxies form the data plane; a control plane configures them, handing out certificates and policy. Because the proxy sees every call, it can enforce mutual TLS, a retry with backoff, a circuit breaker, a bulkhead, and a canary split by percentage, uniformly. The service code makes a normal call to a name, and the mesh resolves and secures it.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are added latency, a retry storm, and a control plane that fails open or closed. The sidecar adds a hop to every call, so keep the mesh off the one path that cannot afford it. A retry inside plus a retry outside multiplies into a storm, so set the budget at one layer. When the control plane is down, decide whether the proxies keep their last policy or stop.',
		},
	],
	anchors: {
		whereItRuns:
			'Istio, Linkerd, Envoy, the proxy most meshes use, and Consul Connect. It secures and observes traffic between microservices without app changes.',
		explainInFive: [
			'A service mesh puts a proxy next to every service and routes calls through it.',
			'It handles mTLS, retries, timeouts, and telemetry in one place.',
			'The proxies are the data plane; a control plane configures them.',
			'Service code makes a normal call and the mesh secures and resolves it.',
			'The hard parts are added latency, a retry storm, and a control plane that stops.',
		],
		productionFailure:
			'A retry at the service and a retry in the mesh both fire on one slow dependency, the retries multiply, and the dependency is hit far harder than the original load.',
	},
};

export const timeSeriesDatabase: Design = {
	id: 'time-series-database',
	slug: 'time-series-database',
	title: 'How a time-series database works',
	lede: 'Stores timestamped numeric samples and answers range and rollup queries, the shape metrics have and a row store handles badly.',
	modules: ['37', '49', '46'],
	kind: 'component',
	domain: 'Analytics and metrics',
	difficulty: 'mid',
	components: [],
	patterns: ['lsm-vs-btree', 'partitioning', 'materialized-views', 'hot-keys'],
	graph: {
		nodes: [
			{ id: 'writer', label: 'Writer', role: 'client', partition: 0, note: 'Appends samples' },
			{
				id: 'node',
				label: 'Ingest node',
				role: 'service',
				partition: 1,
				note: 'Writes and queries by series',
			},
			{
				id: 'chunks',
				label: 'Time chunks',
				role: 'store',
				partition: 2,
				responsibilities: ['compressed blocks per series', 'one chunk per window'],
			},
			{
				id: 'index',
				label: 'Series index',
				role: 'store',
				partition: 2,
				note: 'Labels to chunks',
			},
			{
				id: 'rollup',
				label: 'Rollups',
				role: 'store',
				partition: 2,
				note: 'Precomputed averages and maxes',
			},
		],
		edges: [
			{ from: 'writer', to: 'node', label: 'write sample', kind: 'write' },
			{ from: 'node', to: 'chunks', label: 'append compressed', kind: 'write' },
			{ from: 'node', to: 'index', label: 'index by label', kind: 'write' },
			{ from: 'node', to: 'chunks', label: 'range scan', kind: 'read' },
			{ from: 'node', to: 'rollup', label: 'downsample', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A time-series database stores numbers with a timestamp, one sample after another, and answers a question like the average CPU over the last hour. Metrics arrive in a steady append-only stream, which is a different shape from the rows a relational store is built for.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Samples for one series are written together and compressed into chunks, one chunk per time window, with the timestamp deltas and the values encoded, so a year of a series can be tiny. A label index finds the series, and a rollup precomputes the average or the max, so a dashboard over a month does not scan every raw point.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are cardinality and retention. High cardinality, a label like user id or request id, creates one series per value and blows up the index, which is the classic way to take down a metrics store. Retention and downsampling are the cost controls: keep raw points for days, rollups for months, and drop the rest. Watch a hot series and a query with no time bound.',
		},
	],
	anchors: {
		whereItRuns:
			'InfluxDB, Prometheus, TimescaleDB, Amazon Timestream, and Grafana Mimir. It stores metrics, application telemetry, and IoT readings that arrive as a timestamped stream.',
		explainInFive: [
			'A time-series database stores numbers with a timestamp and answers range queries.',
			'Metrics arrive as a steady append-only stream, a shape a row store handles badly.',
			'Samples for one series compress into time chunks, one chunk per window.',
			'A label index finds the series, and a rollup precomputes long-range aggregates.',
			'The hard parts are high cardinality and retention cost.',
		],
		productionFailure:
			'A label with unbounded values, like a request id, creates millions of series, the index explodes, and the metrics store runs out of memory and stops ingesting.',
	},
};

export const olapWarehouse: Design = {
	id: 'olap-warehouse',
	slug: 'olap-warehouse',
	title: 'How an OLAP warehouse works',
	lede: 'A columnar store built for large analytical scans and aggregations, answering over-all-history questions a row store cannot.',
	modules: ['37', '33', '46'],
	kind: 'component',
	domain: 'Analytics and metrics',
	difficulty: 'senior',
	components: ['object-store-component'],
	patterns: ['lsm-vs-btree', 'partitioning', 'materialized-views'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Analytical query' },
			{
				id: 'engine',
				label: 'Query engine',
				role: 'service',
				partition: 1,
				note: 'Plans a distributed scan and aggregate',
			},
			{
				id: 'columns',
				label: 'Columnar files',
				role: 'store',
				partition: 2,
				responsibilities: ['one column per file', 'sorted, pruned ranges'],
			},
			{
				id: 'workers',
				label: 'Scan workers',
				role: 'service',
				partition: 2,
				note: 'Scan and aggregate in parallel',
			},
			{
				id: 'model',
				label: 'column -> values',
				role: 'store',
				annotation: true,
				beside: 'columns',
				note: 'compressed, read per column',
			},
		],
		edges: [
			{ from: 'client', to: 'engine', label: 'SELECT ... GROUP BY', kind: 'request' },
			{ from: 'engine', to: 'workers', label: 'fan out a scan', kind: 'request' },
			{ from: 'workers', to: 'columns', label: 'scan a column', kind: 'read' },
			{ from: 'columns', to: 'workers', label: 'values', kind: 'response' },
			{ from: 'workers', to: 'engine', label: 'partial aggregate', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'An OLAP warehouse stores data by column, not by row, and it is built for a query that scans a huge amount and returns a small aggregate. That is the opposite of a transaction, so it answers revenue by region by month over five years in seconds where a row store would choke.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Columnar storage means a query reads only the columns it needs, and those columns compress well because neighbor values are similar. The engine plans the query, fans the scan across many workers, and merges the partial aggregates, so throughput scales with the cluster. Files are sorted and partitioned, so the planner can skip whole ranges it does not need.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are an unbounded scan and a bad join key. A query with no partition or time filter scans everything, and a join on a high-cardinality column shuffles enormous data between workers. Partition by time, cluster by the columns you filter on, prune with a sort order, and watch the query planner, because the physical layout decides the cost more than the SQL does.',
		},
	],
	anchors: {
		whereItRuns:
			'Snowflake, Google BigQuery, Amazon Redshift, ClickHouse, and Databricks. It holds the analytics tables a dashboard, a report, or a data scientist queries.',
		explainInFive: [
			'An OLAP warehouse stores data by column and answers large aggregation queries.',
			'A query reads only the columns it needs, and those columns compress well.',
			'The engine fans the scan across many workers and merges partial results.',
			'Sorted, partitioned files let the planner skip ranges it does not need.',
			'The hard parts are an unbounded scan and a join on a high-cardinality column.',
		],
		productionFailure:
			'A dashboard query joins on a high-cardinality column with no date filter, the shuffle is huge, and one query saturates the cluster for everyone.',
	},
};

export const vectorDatabase: Design = {
	id: 'vector-database',
	slug: 'vector-database',
	title: 'How a vector database works',
	lede: 'Stores embedding vectors and finds nearest neighbours by similarity, the index behind semantic search and retrieval for AI.',
	modules: ['32', '37', '46'],
	kind: 'component',
	domain: 'AI and machine learning',
	difficulty: 'senior',
	components: [],
	patterns: ['partitioning', 'replication', 'materialized-views'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Query by a vector' },
			{
				id: 'node',
				label: 'Query service',
				role: 'service',
				partition: 1,
				note: 'Searches the index for the nearest ids',
			},
			{
				id: 'index',
				label: 'Vector index',
				role: 'store',
				partition: 2,
				responsibilities: ['graph or cluster index', 'tunable recall'],
			},
			{
				id: 'vectors',
				label: 'Vectors and payload',
				role: 'store',
				partition: 2,
				note: 'The embeddings and their metadata',
			},
			{
				id: 'replica',
				label: 'Replica',
				role: 'store',
				partition: 2,
				note: 'A copy for reads',
			},
			{
				id: 'model',
				label: 'vector -> ids',
				role: 'store',
				annotation: true,
				beside: 'index',
				note: 'nearest by distance',
			},
		],
		edges: [
			{ from: 'app', to: 'node', label: 'query vector, k', kind: 'request' },
			{ from: 'node', to: 'index', label: 'walk the graph', kind: 'read' },
			{ from: 'index', to: 'node', label: 'candidate ids', kind: 'response' },
			{ from: 'node', to: 'vectors', label: 'fetch payload', kind: 'read' },
			{ from: 'node', to: 'replica', label: 'replicate', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A vector database stores embeddings, a list of numbers that stands for a meaning, and answers find the nearest ones to this. That is the retrieval step behind semantic search and a recommendation, where a keyword match would miss a paraphrase.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'An exact nearest-neighbour search compares the query to every vector, which does not scale, so the store uses an approximate index: a graph to walk (HNSW) or a set of clusters to probe (IVF), trading a little recall for a large speedup. Distance is a metric, cosine or dot product, and the result is a ranked list of ids, then filtered by a payload.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The hard parts are recall and filtering. A smaller, faster index finds a slightly wrong set, so recall, the fraction of true neighbours found, is the dial to watch and must be measured against exact search. Filtering a metadata field after the vector search can starve the result set, so the index must handle the filter. And embeddings drift when the model changes, so a new model version means a re-embed and a re-index.',
		},
	],
	anchors: {
		whereItRuns:
			'Milvus, Pinecone, Weaviate, pgvector, and Cloudflare Vectorize. It powers semantic search, recommendation, deduplication, and the retrieval step of a retrieval-augmented model.',
		explainInFive: [
			'A vector database stores embeddings and finds the nearest ones to a query.',
			'An exact search compares every vector, so it does not scale.',
			'An approximate index trades a little recall for a large speedup.',
			'Distance is a metric, and the result is a ranked list of ids.',
			'The hard parts are recall, filtering after the search, and re-indexing when the model changes.',
		],
		productionFailure:
			'A metadata filter is applied after the vector search, every one of the nearest neighbours is filtered out, and the query returns almost nothing for a filter that has plenty of matches.',
	},
};

export const featureStore: Design = {
	id: 'feature-store',
	slug: 'feature-store',
	title: 'How a feature store works',
	lede: 'A served, versioned repository of ML features shared by training and inference, stopping train/serve skew.',
	modules: ['46', '37', '34'],
	kind: 'component',
	domain: 'AI and machine learning',
	difficulty: 'senior',
	components: ['olap-warehouse', 'key-value-store-component'],
	patterns: ['materialized-views', 'consistency-models', 'cqrs'],
	graph: {
		nodes: [
			{ id: 'trainer', label: 'Training job', role: 'client', partition: 0, note: 'Reads features for training' },
			{
				id: 'pipeline',
				label: 'Feature pipeline',
				role: 'service',
				partition: 1,
				note: 'Computes features from events',
			},
			{
				id: 'server',
				label: 'Serving path',
				role: 'service',
				partition: 1,
				note: 'Reads the latest value at inference',
			},
			{
				id: 'offline',
				label: 'Offline store',
				role: 'store',
				partition: 2,
				responsibilities: ['historical values', 'point-in-time correct'],
			},
			{
				id: 'online',
				label: 'Online store',
				role: 'store',
				partition: 2,
				note: 'Latest value per key, low latency',
			},
			{
				id: 'registry',
				label: 'Feature registry',
				role: 'store',
				partition: 2,
				note: 'Definitions and versions',
			},
		],
		edges: [
			{ from: 'trainer', to: 'offline', label: 'read history', kind: 'read' },
			{ from: 'pipeline', to: 'offline', label: 'write history', kind: 'write' },
			{ from: 'pipeline', to: 'online', label: 'write latest', kind: 'write' },
			{ from: 'server', to: 'online', label: 'read latest', kind: 'read' },
			{ from: 'registry', to: 'pipeline', label: 'feature definition', kind: 'request' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A feature store is a shared, versioned place to keep the inputs a model uses. The same feature, orders in the last 7 days, is computed once, stored, and read both when the model trains and when it serves, so the two see the same value.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'It keeps two copies: an offline store, the history in the warehouse for training, and an online store, the latest value in a key-value store for a fast lookup at serving time. Training needs point-in-time correctness, the value as of the label time, or the model learns from the future. A registry holds each feature definition and version.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure it prevents is train/serve skew: the training pipeline computes a feature one way, the serving code another, and the model is wrong in production and right offline. The two copies are the risk, so both must be written from one definition. Watch the lag between the offline and the online write, a backfill that must not leak the future, and a feature too expensive to compute on the hot path.',
		},
	],
	anchors: {
		whereItRuns:
			'Feast, Tecton, Amazon SageMaker Feature Store, and Vertex AI Feature Store. It serves features to a recommender or a fraud model in training and in production.',
		explainInFive: [
			'A feature store is a shared, versioned place to keep the inputs a model uses.',
			'One feature is computed once and read in both training and serving.',
			'It keeps an offline history for training and an online latest value for serving.',
			'Training needs the value as of the label time, or the model learns from the future.',
			'The failure it prevents is train/serve skew, where the two sides compute a feature differently.',
		],
		productionFailure:
			'The training pipeline fills a missing feature with zero while the serving path fills it with the default, the model sees a different input in production than it trained on, and accuracy silently drops.',
	},
};

export const secretManager: Design = {
	id: 'secret-manager',
	slug: 'secret-manager',
	title: 'How a secret manager works',
	lede: 'Stores and injects credentials, keys, and tokens with audit and rotation, keeping secrets out of code and config.',
	modules: ['48', '39', '49'],
	kind: 'component',
	domain: 'Identity and security',
	difficulty: 'mid',
	components: [],
	patterns: ['failover', 'multi-region'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Requests a secret at startup' },
			{
				id: 'vault',
				label: 'Secret manager',
				role: 'service',
				partition: 1,
				note: 'Authenticates the caller, returns a secret',
			},
			{
				id: 'store',
				label: 'Encrypted secrets',
				role: 'store',
				partition: 2,
				responsibilities: ['sealed with a key', 'versioned'],
			},
			{
				id: 'key',
				label: 'Master key',
				role: 'store',
				partition: 2,
				note: 'From a KMS or HSM',
			},
			{
				id: 'audit',
				label: 'Audit log',
				role: 'store',
				partition: 2,
				note: 'Who read what, when',
			},
		],
		edges: [
			{ from: 'app', to: 'vault', label: 'get secret', kind: 'request' },
			{ from: 'vault', to: 'store', label: 'decrypt', kind: 'read' },
			{ from: 'vault', to: 'key', label: 'unwrap', kind: 'read' },
			{ from: 'vault', to: 'app', label: 'short-lived secret', kind: 'response' },
			{ from: 'vault', to: 'audit', label: 'log the read', kind: 'write' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A secret manager keeps passwords, API keys, and tokens out of code and config files. The application asks for the secret at runtime, the manager authenticates the caller, returns it, and records who read it.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The secrets are stored encrypted, and the encryption key comes from a separate key service, a KMS or an HSM, so the store alone is not enough to read them. The caller authenticates with its own identity, a workload identity or a role, not a shared password. Best practice is short-lived, dynamically generated credentials, so a leaked secret expires, and every read is audited.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are the startup stampede, the rotation that breaks callers, and the secret in a log. Every replica that restarts at once asks for the same secret, so the manager must scale or the clients must cache. A rotation that changes a secret before every caller has the new one is a self-inflicted outage, so allow two valid versions during the overlap. A secret in a log or a crash dump is a leak the audit cannot undo.',
		},
	],
	anchors: {
		whereItRuns:
			'HashiCorp Vault, AWS Secrets Manager, Google Cloud Secret Manager, and Azure Key Vault. It issues database passwords, service tokens, and TLS keys to applications at startup.',
		explainInFive: [
			'A secret manager keeps passwords, keys, and tokens out of code and config.',
			'The application asks for a secret at runtime and the manager returns it.',
			'The secrets are encrypted with a key from a separate KMS or HSM.',
			'Best practice is short-lived credentials, so a leaked secret expires on its own.',
			'The hard parts are a startup stampede and a rotation that breaks callers mid-flight.',
		],
		productionFailure:
			'An operator rotates a database password, callers that cached the old value are not restarted in time, and the service loses its database connection until every one is refreshed.',
	},
};

export const identityAndAccessManagement: Design = {
	id: 'identity-and-access-management',
	slug: 'identity-and-access-management',
	title: 'How identity and access management works',
	lede: 'Authenticates users, issues tokens, and authorizes what they may do, the one trusted source of identity.',
	modules: ['48', '39', '40'],
	kind: 'component',
	domain: 'Identity and security',
	difficulty: 'senior',
	components: [],
	patterns: ['consistency-models', 'consensus'],
	graph: {
		nodes: [
			{ id: 'user', label: 'User', role: 'client', partition: 0, note: 'Signs in' },
			{
				id: 'idp',
				label: 'Identity provider',
				role: 'service',
				partition: 1,
				note: 'Authenticates and issues a token',
			},
			{
				id: 'token',
				label: 'Tokens',
				role: 'store',
				partition: 2,
				responsibilities: ['signed claims', 'short lifetime'],
			},
			{
				id: 'policy',
				label: 'Policy',
				role: 'store',
				partition: 2,
				note: 'Roles and permissions',
			},
			{
				id: 'resource',
				label: 'Resource service',
				role: 'service',
				partition: 3,
				note: 'Checks the token on every call',
			},
		],
		edges: [
			{ from: 'user', to: 'idp', label: 'credentials / SSO', kind: 'request' },
			{ from: 'idp', to: 'token', label: 'issue signed token', kind: 'write' },
			{ from: 'idp', to: 'policy', label: 'read roles', kind: 'read' },
			{ from: 'user', to: 'resource', label: 'call with token', kind: 'request' },
			{ from: 'resource', to: 'idp', label: 'verify token', kind: 'request' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Identity and access management is the one trusted source of who a user is and what they may do. It authenticates them, hands back a token, and every service checks that token instead of keeping its own user table.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Authentication proves identity, often through a federated login (OAuth2, OIDC) so one provider holds the password. The provider issues a signed token, a JWT, with claims about the user and an expiry, and a refresh token to get a new one. Authorization is separate: a policy or a role decides what the verified identity may do, and it is checked at the resource.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are a token that cannot be revoked, an authorization check that trusts the client, and a policy that drifts. A long-lived JWT is valid until it expires, so keep the access token short and guard the refresh path. Verify the signature and the audience on every hop, and never let the client say who it is. Keep the policy in one place, or two services will disagree about what a role means.',
		},
	],
	anchors: {
		whereItRuns:
			'Auth0, Okta, Microsoft Entra ID, Keycloak, and AWS IAM, built on OAuth2 and OIDC. It is the login and permissions layer for any multi-user system.',
		explainInFive: [
			'Identity and access management is the trusted source of who a user is and what they may do.',
			'It authenticates the user, often through a federated login such as OAuth2 or OIDC.',
			'It issues a signed token with claims and a short expiry.',
			'Every service verifies that token instead of keeping its own user table.',
			'The hard parts are revoking a token and checking policy at the resource.',
		],
		productionFailure:
			'An access token is signed with a long lifetime and cannot be revoked, so a stolen token keeps working for hours after the account is locked.',
	},
};

export const observabilityStack: Design = {
	id: 'observability-stack',
	slug: 'observability-stack',
	title: 'How an observability stack works',
	lede: 'Collects metrics, logs, and traces and lets you query and alert on them, the eyes on a distributed system.',
	modules: ['49', '41', '15'],
	kind: 'component',
	domain: 'Analytics and metrics',
	difficulty: 'mid',
	components: ['time-series-database'],
	patterns: ['load-shedding', 'backpressure', 'materialized-views'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Service', role: 'client', partition: 0, note: 'Emits metrics, logs, spans' },
			{
				id: 'agent',
				label: 'Collector',
				role: 'service',
				partition: 1,
				note: 'Batches and forwards each signal',
			},
			{
				id: 'metrics',
				label: 'Metrics store',
				role: 'store',
				partition: 2,
				note: 'Counters and histograms over time',
			},
			{
				id: 'logs',
				label: 'Log store',
				role: 'store',
				partition: 2,
				note: 'Indexed lines',
			},
			{
				id: 'traces',
				label: 'Trace store',
				role: 'store',
				partition: 2,
				note: 'Spans, found by trace id',
			},
			{
				id: 'alert',
				label: 'Alert rules',
				role: 'service',
				partition: 3,
				note: 'Thresholds over the metrics',
			},
		],
		edges: [
			{ from: 'app', to: 'agent', label: 'emit', kind: 'write' },
			{ from: 'agent', to: 'metrics', label: 'samples', kind: 'write' },
			{ from: 'agent', to: 'logs', label: 'lines', kind: 'write' },
			{ from: 'agent', to: 'traces', label: 'spans', kind: 'write' },
			{ from: 'metrics', to: 'alert', label: 'evaluate rules', kind: 'read' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'An observability stack collects three signals: metrics, numbers over time; logs, the events with detail; and traces, one request path across services. Together they answer what is happening, why, and where, which no single service can tell you alone.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Each signal has a store shaped for it: metrics in a time-series store, logs in an indexed store, traces in a store keyed by trace id. A trace carries a context id that every service forwards, so one request can be reassembled across the fleet. Alerts are rules over the metrics with a threshold and a duration, and a dashboard is a set of queries.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are cost, cardinality, and an alert nobody trusts. Metrics and logs cost money by volume, so sample traces, keep raw logs briefly, and roll up the rest. High-cardinality labels and unbounded log fields are the usual bill explosion. An alert that fires on noise trains people to ignore it, so alert on symptoms the user feels, with a threshold held for a duration.',
		},
	],
	anchors: {
		whereItRuns:
			'Prometheus and Grafana, OpenTelemetry, Jaeger, Datadog, and Amazon CloudWatch. It is how on-call sees a system, from the dashboard to the page.',
		explainInFive: [
			'An observability stack collects metrics, logs, and traces.',
			'Metrics are numbers over time, logs are events with detail, traces are one request path.',
			'Each signal goes to a store shaped for it, so it can be queried and charted.',
			'Alerts are rules over the metrics with a threshold and a duration.',
			'The hard parts are cost, a cardinality explosion, and an alert that fires on noise.',
		],
		productionFailure:
			'A cardinality explosion from a new label inflates the metrics store, ingest is dropped under overload, and the dashboard goes blank exactly when the incident starts.',
	},
};

export const notificationGateway: Design = {
	id: 'notification-gateway',
	slug: 'notification-gateway',
	title: 'How a notification gateway works',
	lede: 'Fans a message out to push, email, SMS, and in-app channels through provider APIs, with per-channel retries and receipts.',
	modules: ['47', '45', '41'],
	kind: 'component',
	domain: 'Messaging and realtime',
	difficulty: 'mid',
	components: ['message-queue'],
	patterns: ['fan-out', 'idempotency', 'dead-letter-queue', 'exactly-once'],
	graph: {
		nodes: [
			{ id: 'producer', label: 'Producer', role: 'client', partition: 0, note: 'An event to notify about' },
			{
				id: 'gateway',
				label: 'Notification gateway',
				role: 'service',
				partition: 1,
				note: 'Routes to channels, dedupes',
			},
			{
				id: 'queue',
				label: 'Per-channel queue',
				role: 'queue',
				partition: 1,
				note: 'One queue per channel',
			},
			{
				id: 'provider',
				label: 'Provider',
				role: 'external',
				partition: 2,
				note: 'APNs, FCM, Twilio, SES',
			},
			{
				id: 'receipts',
				label: 'Receipts',
				role: 'store',
				partition: 2,
				note: 'Delivery status and retries',
			},
			{
				id: 'model',
				label: 'id -> status',
				role: 'store',
				annotation: true,
				beside: 'receipts',
				note: 'accepted or failed',
			},
		],
		edges: [
			{ from: 'producer', to: 'gateway', label: 'notify event', kind: 'request' },
			{ from: 'gateway', to: 'queue', label: 'enqueue per channel', kind: 'write' },
			{ from: 'queue', to: 'provider', label: 'send', kind: 'request' },
			{ from: 'provider', to: 'queue', label: 'receipt', kind: 'response' },
			{ from: 'provider', to: 'receipts', label: 'delivery status', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A notification gateway takes an event, your order shipped, and delivers it over push, email, SMS, or in-app. It is not the sender of last resort: it hands each message to a provider, APNs or Twilio, and tracks whether it arrived.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'It fans one event out to the channels the user enabled, dedupes so a retry does not send twice, and queues each channel separately, because a slow SMS provider must not delay a push. Each provider answers with a receipt, accepted or failed, and a failure is retried with backoff. The user channel preferences and quiet hours are part of the routing.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The failure modes are duplicates, provider rate limits, and a channel you do not control. A retry can deliver twice, so carry an idempotency key the provider honors, or a dedupe window. A provider limits the rate, so smooth and queue rather than burst. A push the device never receives is a failure you cannot see, so track the receipt and fall back to email when push is not delivered.',
		},
	],
	anchors: {
		whereItRuns:
			'Apple Push Notification service, Firebase Cloud Messaging, Twilio for SMS, and Amazon SES or SNS for email. It is the send path behind a product notification design.',
		explainInFive: [
			'A notification gateway delivers an event over push, email, SMS, or in-app.',
			'It fans the event out to the channels the user enabled.',
			'It queues each channel separately, so one slow provider does not delay the rest.',
			'Each provider returns a receipt, and a failure is retried with backoff.',
			'The hard parts are duplicates, provider rate limits, and a channel you cannot see.',
		],
		productionFailure:
			'A retry storm after a provider timeout sends the same push three times, and the user sees three identical notifications for one event.',
	},
};

/** Every component, in published order. The barrel concatenates products, components, patterns. */
export const components: Design[] = [
	redis,
	distributedCache,
	messageQueue,
	distributedLog,
	streamProcessor,
	batchEngine,
	changeDataCapture,
	relationalDatabase,
	keyValueStore,
	wideColumnStore,
	documentStore,
	graphDatabase,
	searchIndex,
	objectStore,
	cdn,
	loadBalancer,
	apiGateway,
	rateLimiterComponent,
	coordinationService,
	distributedLock,
	idService,
	scheduler,
	workflowEngine,
	serviceMesh,
	timeSeriesDatabase,
	olapWarehouse,
	vectorDatabase,
	featureStore,
	secretManager,
	identityAndAccessManagement,
	observabilityStack,
	notificationGateway,
];
