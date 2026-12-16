/**
 * Pattern designs: cross-cutting ideas, not a single node on a map.
 */
import type { Design } from './types';

export const consistentHashing: Design = {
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
};

export const replicationAndPartitioning: Design = {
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
};
