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
};

/** Every component, in published order. The barrel concatenates products, components, patterns. */
export const components: Design[] = [redis];
