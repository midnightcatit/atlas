/**
 * Pattern designs: cross-cutting ideas, not a single node on a map. A pattern
 * has no map of its own (a small one only where it genuinely clarifies a flow),
 * and its teaching device is the ladder: know this, go deeper, production detail.
 *
 * The order here is the taxonomy order in docs/research/system-design-taxonomy.md
 * section 3. The barrel concatenates products, then components, then patterns.
 */
import type { Design } from './types';

export const replication: Design = {
	id: 'replication',
	slug: 'replication',
	title: 'Replication',
	lede: 'Copy data onto more than one node so a lost machine does not lose the data and reads can spread, then decide what a stale copy may show.',
	modules: ['38', '37', '46'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['leader-election', 'consistency-models'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Keep a copy of the data on several nodes, so one lost machine is not a lost dataset and reads can be served from more than one place.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Give each partition a leader that takes every write and streams it to followers. The followers lag, and that lag is the price of spreading the reads.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive answer is to wait for every follower, which stalls a write on the slowest one. The right answer is a quorum: wait for a majority, so one slow node cannot stop the write.',
		},
	],
	anchors: {
		whereItRuns:
			'PostgreSQL streaming replication, MySQL binlog replicas, MongoDB replica sets, and Raft stores such as etcd and CockroachDB. Managed: Amazon RDS read replicas, Aurora, and Cloud Spanner.',
		explainInFive: [
			'Replication keeps more than one copy of the data so a machine loss does not lose it.',
			'A partition has a leader that takes the writes and followers that copy them.',
			'Replication is usually asynchronous, so a follower lags behind the leader.',
			'A read served from a lagging follower can return data older than what the writer already changed.',
			'The hard part is failing over to a new leader without losing the last writes or splitting the cluster.',
		],
		productionFailure:
			'A read from a lagging replica shows the user data they already changed, or a failover promotes the most lagged follower and silently drops the last writes.',
	},
};

export const partitioning: Design = {
	id: 'partitioning',
	slug: 'partitioning',
	title: 'Partitioning (sharding)',
	lede: 'Split the data across many nodes so the working set is not bounded by one machine, and pick a key that spreads the load and the queries.',
	modules: ['38', '37', '32'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['consistent-hashing', 'hot-keys'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Divide the data into shards by a key, so each node holds a slice and no single machine has to hold or serve everything.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Choose the key by the query, not by convenience: a good key spreads writes evenly and lets most reads hit one shard instead of fanning out to all of them.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive key is a timestamp under range partitioning, which lands every new write at the end of one range, or a low-cardinality column, which piles writes onto one shard. The fix is a high-cardinality key with a spread, and a plan to rebalance when a shard grows.',
		},
	],
	anchors: {
		whereItRuns:
			'Cassandra and DynamoDB partition by a partition key, MongoDB shards by a shard key, and PostgreSQL and Vitess shard by range or hash. Every large table is sharded somehow.',
		explainInFive: [
			'Partitioning splits the data into shards so no one machine holds it all.',
			'Each row goes to a shard chosen by its key, so the key decides where everything lands.',
			'A good key spreads the writes and keeps a query on one shard.',
			'A cross-shard query has to fan out and merge, which is slower and more fragile.',
			'The hard part is a key that stays balanced as the data grows, and rebalancing without downtime.',
		],
		productionFailure:
			'A timestamp key under range partitioning sends every new write to the last shard, which melts while the rest sit idle.',
	},
};

export const consistentHashing: Design = {
	id: 'consistent-hashing',
	slug: 'consistent-hashing',
	title: 'Consistent hashing',
	lede: 'Map a key to one node so that adding or losing a machine moves a little data, not all of it.',
	modules: ['32', '38', '46'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['partitioning'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Hash each key and each node onto a ring and send a key to the next node clockwise, so the assignment is agreed without a central table.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Place each physical node at several points on the ring (virtual nodes) so the load spreads evenly and a node join moves only its share of the keys.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The ring spreads keys, not traffic: one hot key still lands on one node. Copy each key to the next few nodes so a node loss is covered before rebalancing finishes.',
		},
	],
	anchors: {
		whereItRuns:
			'Amazon DynamoDB and Cassandra partition with a ring, Redis Cluster uses hash slots, and CDNs and load balancers that pin a session use the same idea.',
		explainInFive: [
			'Consistent hashing maps each key and each node onto a ring.',
			'A key goes to the first node clockwise from its hash, so the assignment needs no lookup table.',
			'Adding or removing a node moves only the keys between it and its neighbour, not every key.',
			'Virtual nodes spread each physical node around the ring so the load is even.',
			'The hard part is hot keys and skew, which the ring alone does not fix.',
		],
		productionFailure:
			'One extremely hot key lands on a single node and saturates it, because the ring spreads keys evenly, not traffic.',
	},
};

export const quorums: Design = {
	id: 'quorums',
	slug: 'quorums',
	title: 'Quorums',
	lede: 'Require a majority of replicas to agree before a read or a write counts, to bound staleness and stop two sides from both winning.',
	modules: ['38', '46', '37'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['replication', 'consensus'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A quorum is a majority of the copies. A write counts once a majority has it, and a read asks a majority, so the two sets must overlap on at least one current copy.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Pick read and write quorums that overlap, so the read sees the latest write. Sizing both to a majority is the common choice that keeps the overlap true.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'Overlap is lost when R plus W is at most N, not from a small W on its own: with three replicas, a read of all three and a write of one still overlap, but drop the read to one and a read can miss the newest write. Quorums also need a tie-breaker for equal versions.',
		},
	],
	anchors: {
		whereItRuns:
			'Cassandra offers tunable read and write quorums; DynamoDB does not, and instead lets a GetItem ask for a strongly consistent read (ConsistentRead). Every Raft or Paxos group commits on a majority, the same arithmetic ZooKeeper and etcd use.',
		explainInFive: [
			'A quorum is a majority of the replicas that must agree before a change counts.',
			'A write is accepted once a write quorum stores it, and a read asks a read quorum.',
			'If the two quorums overlap, the read is guaranteed to see the newest write.',
			'Smaller quorums are faster but stop guaranteeing that overlap.',
			'The hard part is the failure case: a tie on two versions needs a rule to pick the winner.',
		],
		productionFailure:
			'A write quorum set to one for speed drops the read-write overlap, so a read quietly returns an older value than the one just written.',
	},
};

export const transactions: Design = {
	id: 'transactions',
	slug: 'transactions',
	title: 'Transactions and isolation',
	lede: 'Group reads and writes into one all-or-nothing unit, and pick the isolation level that hides the anomalies you cannot accept.',
	modules: ['37', '38', '10'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['idempotency'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A transaction makes a group of reads and writes all happen or none happen, so a crash or an error halfway cannot leave the data in between.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Isolation decides what concurrent transactions see of each other. Pick the level by the anomaly you cannot tolerate: a lost update, a read of uncommitted data, or a value that changes mid-query.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive choice is the default level, which is often read-committed and still allows lost updates. For a balance or a counter, take an explicit row lock or a serializable check, or two writes silently overwrite each other.',
		},
	],
	anchors: {
		whereItRuns:
			'PostgreSQL and MySQL with MVCC and selectable isolation levels, SQL Server with its own levels, and CockroachDB and Spanner with serializable across regions.',
		explainInFive: [
			'A transaction makes a group of reads and writes all-or-nothing.',
			'Isolation decides what one transaction can see of another running at the same time.',
			'The weaker the isolation, the more concurrency and the more anomalies are allowed.',
			'A lost update is the classic bite: two writers read the same value and both write back, so one change vanishes.',
			'The hard part is picking the weakest level that still forbids the anomaly your data cannot survive.',
		],
		productionFailure:
			'Two concurrent requests read the same balance, both subtract, and both write back, so the account is debited once instead of twice.',
	},
};

export const consensus: Design = {
	id: 'consensus',
	slug: 'consensus',
	title: 'Consensus',
	lede: 'Get a set of unreliable nodes to agree on one value or one order, the basis of leader election and the replicated log.',
	modules: ['38', '46', '50'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['replication', 'quorums', 'leader-election'],
	graph: {
		nodes: [
			{ id: 'client', label: 'Client', role: 'client', partition: 0, note: 'Sends a value to commit' },
			{
				id: 'leader',
				label: 'Leader',
				role: 'service',
				partition: 1,
				responsibilities: ['Accept the write', 'Assign the log index', 'Replicate to followers'],
			},
			{ id: 'log', label: 'Replicated log', role: 'store', partition: 2, note: 'One ordered entry per value' },
			{ id: 'f1', label: 'Follower', role: 'store', partition: 3, note: 'Votes, then applies in order' },
			{ id: 'f2', label: 'Follower', role: 'store', partition: 3, note: 'Votes, then applies in order' },
			{ id: 'f3', label: 'Follower', role: 'store', partition: 3, note: 'Votes, then applies in order' },
		],
		edges: [
			{ from: 'client', to: 'leader', label: 'propose(value)', kind: 'request' },
			{ from: 'leader', to: 'log', label: 'append at index i', kind: 'write' },
			{ from: 'leader', to: 'f1', label: 'AppendEntries(i)', kind: 'async' },
			{ from: 'leader', to: 'f2', label: 'AppendEntries(i)', kind: 'async' },
			{ from: 'leader', to: 'f3', label: 'AppendEntries(i)', kind: 'async' },
			{ from: 'f1', to: 'leader', label: 'ack', kind: 'response' },
			{ from: 'f2', to: 'leader', label: 'ack', kind: 'response' },
			{ from: 'f3', to: 'leader', label: 'ack', kind: 'response' },
			{ from: 'leader', to: 'client', label: 'committed', kind: 'response' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Consensus makes a group of nodes agree on one value or one order, even when some are slow or dead, so every node applies the same sequence.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The usual shape is a leader that proposes, a majority that accepts, and a log that records the agreed order. A value is committed once a majority has it, so a minority cannot change it alone.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive attempt is to let any node accept a write, which two partitions can do at once and diverge. Consensus forces a single order through a majority and a term number, so a stale leader is rejected.',
		},
	],
	anchors: {
		whereItRuns:
			'Raft in etcd, Consul, and CockroachDB; Paxos and Multi-Paxos in Chubby and Spanner; Zab in ZooKeeper. Kafka uses a Raft-like controller for metadata.',
		explainInFive: [
			'Consensus gets a group of unreliable nodes to agree on one value or one order.',
			'A leader proposes the value and a majority must accept it before it counts.',
			'The agreed values form a log, and every node applies the log in the same order.',
			'A term or generation number rejects a leader that has been superseded.',
			'The hard part is safety under a partition: two leaders must not both commit.',
		],
		productionFailure:
			'A partition lets two nodes each believe they lead and both commit, so the log diverges and the copies can never be merged without discarding one side.',
	},
};

export const consistencyModels: Design = {
	id: 'consistency-models',
	slug: 'consistency-models',
	title: 'Consistency models',
	lede: 'Name the promise a system makes about what a reader sees, so callers know what they may assume instead of guessing.',
	modules: ['38', '37', '53'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['replication', 'consensus'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A consistency model is the contract for readers: it says whether a read can be stale, out of order, or always current, so a caller can reason about what it sees.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The common ones form a ladder: linearizable (as if one copy), causal (no cause seen after its effect), read-your-writes (you see your own change), and eventual (the copies converge if writes stop).',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive move is to say "strong consistency" without naming the model, so nobody knows the guarantee. Name the weakest model the product can tolerate and route reads to match it.',
		},
	],
	anchors: {
		whereItRuns:
			'Spanner and CockroachDB offer linearizable reads, DynamoDB offers eventually consistent and strongly consistent reads per call, and Cassandra and MongoDB offer tunable read concerns.',
		explainInFive: [
			'A consistency model names what a reader is allowed to see.',
			'Linearizable means every read looks like the one latest copy.',
			'Causal means you never see an effect before its cause.',
			'Read-your-writes means you see your own last write, even from another replica.',
			'The hard part is choosing the weakest model that still keeps the product correct.',
		],
		productionFailure:
			'A user saves a profile, is routed to a lagging replica on the next request, and sees the old value, so they save again and again, each time on stale data.',
	},
};

export const capAndPacelc: Design = {
	id: 'cap-and-pacelc',
	slug: 'cap-and-pacelc',
	title: 'CAP and PACELC',
	lede: 'Trade consistency against availability when the network splits, and latency against consistency when it does not.',
	modules: ['38', '53', '37'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['consistency-models', 'partitioning'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'CAP says that when the network splits, a system can keep consistency or availability, not both, so every store picks a side for that moment.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'PACELC extends it: even with no partition (the E), a system still trades latency against consistency. Waiting for a quorum is the usual latency you pay for a stronger promise.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive reading is that CAP applies all the time, so teams argue about it on a healthy day. It only bites during a partition; the rest of the time the real choice is latency against consistency.',
		},
	],
	anchors: {
		whereItRuns:
			'DynamoDB and Cassandra lean AP and tunable, and Spanner and CockroachDB lean CP with a quorum. A single-node store is CP by having one copy, but Redis Cluster replicates asynchronously, so an acknowledged write can be lost when a replica replaces an unreachable primary.',
		explainInFive: [
			'CAP says a split network forces a choice between consistency and availability.',
			'Consistency here means every node agrees on the latest value; availability means every node still answers.',
			'PACELC adds that with no partition, the trade is latency against consistency.',
			'A quorum wait is the latency you pay to keep the consistency promise.',
			'The hard part is deciding, per product, which side of each trade you can live with.',
		],
		productionFailure:
			'A team assumes strong consistency because the store advertises it, but under a partition the store drops to availability and serves stale reads that the app never handled.',
	},
};

export const leaderElection: Design = {
	id: 'leader-election',
	slug: 'leader-election',
	title: 'Leader election and failure detection',
	lede: 'Choose one node to coordinate and detect when it stops, using heartbeats, leases, or a generation number.',
	modules: ['38', '50', '46'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['consensus'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Elect one node to be the leader so a single writer coordinates the work, and let the others follow it.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Detect a dead leader with heartbeats and a timeout. A lease bounds how long a leader may act, so a paused leader cannot act after it should have stopped.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive design elects on a plain timeout, so a slow network makes two nodes both time out and both claim leadership. A quorum and a generation number make the second claim lose, and the resource must reject a write from a stale generation, or a paused leader that wakes still writes.',
		},
	],
	anchors: {
		whereItRuns:
			'Raft and Zab elections in etcd and ZooKeeper, the Kafka controller, Kubernetes leader election via leases, and a database primary promoted by Patroni or a managed failover.',
		explainInFive: [
			'Leader election picks one node to coordinate the others.',
			'Failure detection notices when that node stops, usually by missing heartbeats.',
			'A lease gives the leader a bounded term so it stops acting even if it cannot hear anyone.',
			'A generation or term number makes an old leader lose to a new one, and the resource must reject a write from a stale generation.',
			'The hard part is a paused leader that comes back and still thinks it leads.',
		],
		productionFailure:
			'A leader freezes on a long garbage-collection pause, misses its heartbeat, and a new leader starts; the old one wakes and both write, corrupting the log.',
	},
};

export const idempotency: Design = {
	id: 'idempotency',
	slug: 'idempotency',
	title: 'Idempotency',
	lede: 'Make an operation safe to repeat, so a retry or a redelivery cannot apply it twice.',
	modules: ['38', '40', '37'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: [],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'An idempotent operation gives the same result however many times it runs, so a retry after an unknown outcome is safe.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The usual tool is a key the caller sends with the request. The server records the key and its result, and a repeat with the same key returns the stored result instead of running again.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive fix is to check "does it exist" then insert, which two retries both pass. The key has to be enforced by a unique constraint, so the second write is rejected by the database, not by a race.',
		},
	],
	anchors: {
		whereItRuns:
			'Stripe takes an Idempotency-Key header and Square takes an idempotency_key field in the JSON body; AWS APIs take a client token, Kafka producers use a producer id and sequence, and Postgres enforces the key with a unique index.',
		explainInFive: [
			'An idempotent operation has the same effect whether it runs once or many times.',
			'A retry is normal, because a network timeout leaves the outcome unknown.',
			'The caller sends an idempotency key so the server can recognise the repeat.',
			'The server stores the key and the result, and returns the stored result on a repeat.',
			'The hard part is enforcing the key atomically, so two retries cannot both run.',
		],
		productionFailure:
			'A charge times out, the client retries with no key, and the customer is billed twice because the server had no way to tell the retry from a new charge.',
	},
};

export const exactlyOnce: Design = {
	id: 'exactly-once',
	slug: 'exactly-once',
	title: 'Exactly-once delivery',
	lede: 'Combine idempotency and a transaction so each message takes effect once, even across a crash or a redelivery.',
	modules: ['38', '47', '37'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['idempotency', 'transactions'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Exactly-once means each message changes the state once, no matter how many times it is delivered or processed.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Delivery is at-least-once, so the guarantee comes from the consumer: dedupe on a message id, and commit the offset and the state change in one transaction so a crash replays neither twice.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive claim is that the broker alone gives exactly-once, but the moment a side effect leaves the broker (an email, a payment) the guarantee is gone. Make the side effect idempotent and keyed, or it will double.',
		},
	],
	anchors: {
		whereItRuns:
			'Kafka transactions and idempotent producers, Flink and Spark checkpoints, SQS with a dedupe id in FIFO mode, and any consumer that dedupes on a key.',
		explainInFive: [
			'Exactly-once means each message takes effect one time.',
			'Most brokers deliver at-least-once, so a redelivery is expected.',
			'The consumer makes it exactly-once by deduping on a message id.',
			'The offset and the state change commit together, so a crash does not double or lose the effect.',
			'The hard part is a side effect outside the transaction, which the broker cannot make exactly-once for you.',
		],
		productionFailure:
			'The consumer applies the message, crashes before committing the offset, and on restart replays it, so a side effect that was not keyed fires twice.',
	},
};

export const transactionalOutbox: Design = {
	id: 'transactional-outbox',
	slug: 'transactional-outbox',
	title: 'Transactional outbox',
	lede: 'Write the state change and the event to send in one local transaction, then publish from the outbox, so neither is lost.',
	modules: ['37', '47', '38'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['transactions', 'idempotency'],
	graph: {
		nodes: [
			{ id: 'service', label: 'Service', role: 'service', partition: 0, note: 'Handles the command' },
			{ id: 'db', label: 'Business tables', role: 'store', partition: 1, note: 'The real state' },
			{ id: 'outbox', label: 'Outbox table', role: 'store', partition: 1, note: 'The event to publish' },
			{ id: 'relay', label: 'Relay', role: 'service', partition: 2, note: 'Reads and publishes the outbox' },
			{ id: 'log', label: 'Kafka topic', role: 'queue', partition: 3, note: 'The published events' },
			{ id: 'consumer', label: 'Consumer', role: 'service', partition: 4, note: 'Applies the event' },
			{ id: 'model', label: 'id, type, payload, published_at', role: 'store', annotation: true, beside: 'outbox', note: 'One row per event' },
		],
		edges: [
			{ from: 'service', to: 'db', label: 'INSERT / UPDATE', kind: 'write' },
			{ from: 'service', to: 'outbox', label: 'INSERT event (same txn)', kind: 'write' },
			{ from: 'relay', to: 'outbox', label: 'poll unpublished', kind: 'read' },
			{ from: 'relay', to: 'log', label: 'publish', kind: 'async' },
			{ from: 'relay', to: 'outbox', label: 'mark published', kind: 'write' },
			{ from: 'log', to: 'consumer', label: 'deliver', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Write the state change and the event to publish in one database transaction, so the two cannot disagree.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'A relay reads the unpublished rows and publishes them, then marks them sent. Because the event is stored before it is published, a crash loses nothing.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive design writes the database and publishes to the broker as two steps, so a crash between them loses the event or sends one with no state change. The outbox makes the database the source of truth, and the relay may publish twice, so consumers dedupe.',
		},
	],
	anchors: {
		whereItRuns:
			'Debezium and other CDC readers tail the outbox or the WAL, or a relay job polls it. Kafka and Postgres are the common pair, and every microservice that must not lose an event uses some form of it.',
		explainInFive: [
			'The outbox pattern publishes an event without losing it or double-writing.',
			'The state change and the event row go in one local database transaction.',
			'A relay reads unpublished rows and publishes them to the broker.',
			'The relay may publish twice, so the consumer dedupes on the event id.',
			'The hard part is the publish step, which sits outside the transaction and must be retried safely.',
		],
		productionFailure:
			'The service writes the order, then crashes before publishing, so the database has the order and the rest of the system never hears about it.',
	},
};

export const eventSourcing: Design = {
	id: 'event-sourcing',
	slug: 'event-sourcing',
	title: 'Event sourcing',
	lede: 'Persist state as an append-only sequence of events and derive the current state by replay.',
	modules: ['37', '38', '34'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['cqrs', 'transactions'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Store every change as an event in an append-only log, and rebuild the current state by replaying them, instead of storing only the latest row.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The log is the source of truth, so state is a projection you can rebuild. New read models can be built by replaying the same events from the start.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive start replays the whole log on every read, which gets slow as the log grows. Keep periodic snapshots and replay only the events since the last one, and version the event schema, because events are immutable.',
		},
	],
	anchors: {
		whereItRuns:
			'Kafka as the log, EventStoreDB, and event-sourced ledgers at banks. Axon and Marten build it on a relational store, and every audit trail is a small version of it.',
		explainInFive: [
			'Event sourcing stores the sequence of changes, not just the current value.',
			'Current state is derived by replaying the events in order.',
			'The log is the source of truth, so any read model can be rebuilt from it.',
			'Snapshots keep replay short as the log grows.',
			'The hard part is immutable, versioned events: a schema change is a new event type, never an edit.',
		],
		productionFailure:
			'An event schema is changed in place, so old events no longer replay, and a rebuild of state fails or silently produces the wrong balance.',
	},
};

export const cqrs: Design = {
	id: 'cqrs',
	slug: 'cqrs',
	title: 'CQRS',
	lede: 'Separate the write model from one or more read models, each shaped for its own query.',
	modules: ['37', '38', '34'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['event-sourcing', 'materialized-views'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Command query responsibility segregation splits the path that changes data from the paths that read it, so each can be shaped for its own job.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Writes go to a normalised model that enforces the rules, and reads come from denormalised views built for the queries. The views update from the write side, usually through events.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive version builds a view for every screen, which multiplies the systems to keep in sync. Use CQRS where the read and write shapes really differ, and accept that a read view lags the write, so the UI must handle the gap.',
		},
	],
	anchors: {
		whereItRuns:
			'A write database plus a search index or an analytics store, kept in sync by Kafka or CDC. Elasticsearch behind a store, and read models in a warehouse, are the common shapes.',
		explainInFive: [
			'CQRS separates the write model from the read models.',
			'The write side enforces the rules on a normalised model.',
			'The read side serves denormalised views shaped for each query.',
			'The views update from the write side, so they lag behind it.',
			'The hard part is the lag: a user can write and then read a view that has not caught up.',
		],
		productionFailure:
			'A user saves a change, the write succeeds, but the read view has not caught up, so the next page shows the old data and the user thinks the save failed.',
	},
};

export const sagas: Design = {
	id: 'sagas',
	slug: 'sagas',
	title: 'Sagas',
	lede: 'Coordinate a long multi-service transaction as a sequence of local steps with compensating actions.',
	modules: ['38', '47', '37'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['idempotency', 'transactions'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A saga runs a multi-step business process as a series of local transactions, one per service, instead of one global lock.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Each step has a compensating action that undoes it. If a later step fails, the saga runs the compensations in reverse, so the whole process rolls back without a distributed lock.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive plan forgets that a compensation can also fail, or that a step can run twice. Every step and compensation must be idempotent, and the saga must be durable, so a crash mid-saga resumes rather than restarts.',
		},
	],
	anchors: {
		whereItRuns:
			'Temporal and Camunda orchestrate sagas; AWS Step Functions and Azure Durable Functions run them as state machines; order, booking, and payment flows use them everywhere.',
		explainInFive: [
			'A saga is a long transaction split into local steps across services.',
			'Each step commits on its own, so no global lock is held.',
			'If a step fails, compensating actions undo the earlier ones.',
			'The compensations run in reverse, leaving the system consistent without a rollback.',
			'The hard part is that steps and compensations can fail or repeat, so all of them must be idempotent.',
		],
		productionFailure:
			'A payment step fails after the inventory step reserved stock, and the compensation for the reservation itself times out, so stock is held forever with no order.',
	},
};

export const twoPhaseCommit: Design = {
	id: 'two-phase-commit',
	slug: 'two-phase-commit',
	title: 'Two-phase commit',
	lede: 'Commit across several nodes atomically with a prepare phase and a commit phase, at the cost of blocking on failure.',
	modules: ['38', '37', '46'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['consensus', 'transactions'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Wants one atomic commit' },
			{ id: 'coord', label: 'Coordinator', role: 'service', partition: 1, responsibilities: ['Ask all to prepare', 'Decide commit or abort', 'Tell all the decision'] },
			{ id: 'p1', label: 'Participant', role: 'store', partition: 2, note: 'Prepare, then commit or abort' },
			{ id: 'p2', label: 'Participant', role: 'store', partition: 2, note: 'Prepare, then commit or abort' },
			{ id: 'p3', label: 'Participant', role: 'store', partition: 2, note: 'Prepare, then commit or abort' },
		],
		edges: [
			{ from: 'app', to: 'coord', label: 'begin', kind: 'request' },
			{ from: 'coord', to: 'p1', label: 'prepare', kind: 'request' },
			{ from: 'coord', to: 'p2', label: 'prepare', kind: 'request' },
			{ from: 'coord', to: 'p3', label: 'prepare', kind: 'request' },
			{ from: 'p1', to: 'coord', label: 'vote', kind: 'response' },
			{ from: 'p2', to: 'coord', label: 'vote', kind: 'response' },
			{ from: 'p3', to: 'coord', label: 'vote', kind: 'response' },
			{ from: 'coord', to: 'p1', label: 'commit', kind: 'async' },
			{ from: 'coord', to: 'p2', label: 'commit', kind: 'async' },
			{ from: 'coord', to: 'p3', label: 'commit', kind: 'async' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Two-phase commit makes several nodes commit or abort together: a prepare phase asks them to be ready, and a commit phase tells them the outcome.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'A participant that votes yes has locked its rows and must wait for the decision. If every participant votes yes, the coordinator commits; if any votes no, it aborts.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive assumption is that the coordinator never dies. If it does after some participants commit, the rest hold their locks and block, waiting for a decision that never comes. This is why 2PC is rare across services and common inside one database.',
		},
	],
	anchors: {
		whereItRuns:
			'XA transactions in databases and message brokers, and distributed transactions in some RDBMS clusters. Across microservices it is usually replaced by sagas, and consensus (Raft) is used instead for replication.',
		explainInFive: [
			'Two-phase commit commits several nodes atomically in two rounds.',
			'First the coordinator asks every participant to prepare and hold its locks.',
			'If all vote yes, the coordinator tells them to commit; if any votes no, all abort.',
			'A prepared participant is blocked until it hears the decision.',
			'The hard part is a coordinator that dies, leaving participants blocked forever.',
		],
		productionFailure:
			'The coordinator crashes after telling one participant to commit, so the others stay locked and blocked, and the whole cluster stalls until an operator intervenes.',
	},
};

export const deadLetterQueue: Design = {
	id: 'dead-letter-queue',
	slug: 'dead-letter-queue',
	title: 'Dead letter queue',
	lede: 'Park messages that fail processing repeatedly so they do not block the healthy path and can be inspected.',
	modules: ['47', '38', '41'],
	kind: 'pattern',
	domain: 'Messaging and realtime',
	difficulty: 'mid',
	components: [],
	patterns: ['retry-and-backoff', 'idempotency'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'When a message keeps failing, move it aside to a separate queue instead of retrying it forever, so the healthy messages keep flowing.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Count the attempts and set a maximum. After that, the message goes to the dead letter queue with its error, and an operator or a job can inspect, fix, and replay it.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive setup retries forever, so one poison message blocks its partition and the whole stream backs up behind it. Set a redrive limit, alert on the dead letter queue, and make replay idempotent.',
		},
	],
	anchors: {
		whereItRuns:
			'SQS dead-letter queues with a maxReceiveCount, Kafka retry and DLT topics, RabbitMQ dead-letter exchanges, and every queue that has a redrive policy.',
		explainInFive: [
			'A dead letter queue holds messages that keep failing processing.',
			'Each message is retried a set number of times before it is moved aside.',
			'Moving it aside keeps a poison message from blocking the healthy ones.',
			'The dead letter queue is inspected, fixed, and replayed.',
			'The hard part is a replay that is not idempotent, which applies the message twice.',
		],
		productionFailure:
			'A single malformed message fails every attempt and, with no redrive limit, blocks its partition so the entire stream stalls behind it.',
	},
};

export const cachingStrategies: Design = {
	id: 'caching-strategies',
	slug: 'caching-strategies',
	title: 'Caching strategies',
	lede: 'Choose where the cache sits and who fills it: cache-aside, read-through, write-through, write-behind.',
	modules: ['38', '46', '37'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: [],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A cache holds a copy of hot data closer to the reader, so a repeated read skips the slow store.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Name who fills the cache and when it is written. Cache-aside has the app read the cache and fill it on a miss; write-through writes the cache and the store together; write-behind writes the cache and flushes the store later.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive choice caches everything with no eviction or TTL, so the cache fills with cold data and never frees memory. Pick an eviction policy (LRU) and a TTL that matches how stale the data may be.',
		},
	],
	anchors: {
		whereItRuns:
			'Redis and Memcached as the cache, Varnish and CDNs at the edge, and the page cache in the kernel. Managed: ElastiCache, Memorystore, and Cloudflare cache.',
		explainInFive: [
			'A cache stores hot data close to the reader to avoid a slow lookup.',
			'Cache-aside has the app check the cache and fill it on a miss.',
			'Write-through keeps the cache and the store in step on every write.',
			'Write-behind writes the cache first and flushes the store later.',
			'The hard part is eviction and TTL, or the cache grows without bound and serves stale data.',
		],
		productionFailure:
			'A cache with no TTL and no eviction fills up, so writes start failing, and the app falls back to the database, which the cache was there to protect.',
	},
};

export const cacheInvalidation: Design = {
	id: 'cache-invalidation',
	slug: 'cache-invalidation',
	title: 'Cache invalidation',
	lede: 'Decide when a cached value is stale and remove or refresh it, the hard half of caching.',
	modules: ['38', '37', '46'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['caching-strategies'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'When the source changes, the cached copy is wrong until it is removed or refreshed, so invalidation is the rule for when that happens.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Two families: a TTL that lets the value expire on its own, and an explicit delete or update on write. A short TTL is simple; explicit invalidation is fresher but must reach every cache that holds the key.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive order deletes the cache then writes the store, so a concurrent read refills the cache with the old value. Write the store first, then delete the cache, and accept that a delete can fail and needs a retry or a short TTL as backstop.',
		},
	],
	anchors: {
		whereItRuns:
			'Redis DEL and pub/sub to fan a delete to every node, CDC events that invalidate on change, and CDN purge APIs at the edge. Every cache with a TTL is doing invalidation lazily.',
		explainInFive: [
			'Cache invalidation removes or refreshes a cached value when the source changes.',
			'A TTL expires the value on its own after a fixed time.',
			'An explicit delete removes the key as soon as the write happens.',
			'The delete must reach every cache that holds the key, or some readers stay stale.',
			'The hard part is ordering: a read between the write and the delete can refill the old value.',
		],
		productionFailure:
			'A cache delete and a concurrent read race, the read refills the cache with the old value, and the stale entry outlives the write that should have replaced it.',
	},
};

export const cacheStampede: Design = {
	id: 'cache-stampede',
	slug: 'cache-stampede',
	title: 'Cache stampede and thundering herd',
	lede: 'Stop many callers from rebuilding the same expired entry at once, with a lock, a lease, or stale-while-revalidate.',
	modules: ['38', '46', '41'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['caching-strategies', 'cache-invalidation'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'When a hot key expires, every caller misses at once and they all hit the store to rebuild the same value, which can overload it.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Let one caller rebuild while the rest wait or serve the stale value. A short lock, a lease, or stale-while-revalidate keeps the store from seeing the whole herd.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive fix adds a lock but never times it out, so a caller that dies holding the lock blocks every rebuild. Give the lock a short TTL, and stagger the expiries of hot keys so they do not all lapse together.',
		},
	],
	anchors: {
		whereItRuns:
			'A per-key mutex in Redis (SET NX with a TTL), Varnish and CDN request coalescing, and HTTP stale-while-revalidate. Every hot cache faces it.',
		explainInFive: [
			'A cache stampede is many callers rebuilding the same expired key at once.',
			'They all miss together and all query the store for the same value.',
			'The store sees a burst it was never sized for and slows or fails.',
			'A lock, a lease, or stale-while-revalidate lets one caller rebuild for the rest.',
			'The hard part is the lock itself, which must expire so a dead holder does not block forever.',
		],
		productionFailure:
			'A popular key expires at peak, thousands of requests hit the database at once, and the database that the cache was protecting falls over.',
	},
};

export const hotKeys: Design = {
	id: 'hot-keys',
	slug: 'hot-keys',
	title: 'Hot keys and hot partitions',
	lede: 'Spread or replicate the few keys taking most of the traffic so one shard does not melt.',
	modules: ['38', '46', '32'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['partitioning', 'consistent-hashing'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A hot key is one key that takes far more traffic than the rest, so whichever shard holds it does all the work.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Split the hot key into several sub-keys and sum them on read, or replicate the key to many nodes and let readers pick one. Both spread the load the single key would have concentrated.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive fix adds more shards, which does not help because the hot key still maps to one shard. You must change the key or copy it, and you must find the hot key first, since the average looks healthy.',
		},
	],
	anchors: {
		whereItRuns:
			'A sharded cache or store (Redis Cluster, DynamoDB, Cassandra), a write-sharded counter, and any system where one celebrity, tenant, or product dominates the traffic.',
		explainInFive: [
			'A hot key is one key that receives most of the traffic.',
			'Because the key maps to one shard, that shard does all the work.',
			'Adding shards does not help, since the key still lands on one of them.',
			'The fix is to split the key into sub-keys or replicate it across nodes.',
			'The hard part is noticing, because the average load looks fine while one shard is on fire.',
		],
		productionFailure:
			'One viral post or one large tenant pins a single shard at full CPU while the rest sit idle, and every request for that key times out.',
	},
};

export const readReplicas: Design = {
	id: 'read-replicas',
	slug: 'read-replicas',
	title: 'Read replicas',
	lede: 'Serve reads from followers to lift read throughput and cut latency, accepting replication lag.',
	modules: ['37', '38', '46'],
	kind: 'pattern',
	domain: 'Storage and files',
	difficulty: 'mid',
	components: [],
	patterns: ['replication', 'consistency-models'],
	graph: {
		nodes: [
			{ id: 'app', label: 'Application', role: 'client', partition: 0, note: 'Reads and writes' },
			{ id: 'leader', label: 'Primary', role: 'store', partition: 1, note: 'Takes every write' },
			{ id: 'r1', label: 'Read replica', role: 'store', partition: 2, note: 'Serves reads, lags the primary' },
			{ id: 'r2', label: 'Read replica', role: 'store', partition: 2, note: 'Serves reads, lags the primary' },
		],
		edges: [
			{ from: 'app', to: 'leader', label: 'INSERT / UPDATE', kind: 'write' },
			{ from: 'leader', to: 'r1', label: 'replication stream', kind: 'async' },
			{ from: 'leader', to: 'r2', label: 'replication stream', kind: 'async' },
			{ from: 'app', to: 'r1', label: 'SELECT', kind: 'read' },
			{ from: 'app', to: 'r2', label: 'SELECT', kind: 'read' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Add followers that copy the primary and serve reads, so the primary is free for writes and reads scale out.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Followers replicate asynchronously, so they lag. Route reads that can tolerate staleness to a replica, and send reads that must be current, such as after a write, to the primary.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive routing sends every read to a replica, so a user who just wrote reads their own stale data. Send that user to the primary for a short window, or pin them to a replica that has caught up.',
		},
	],
	anchors: {
		whereItRuns:
			'PostgreSQL streaming replicas, MySQL read replicas, and managed equivalents such as Amazon RDS read replicas and Aurora replicas, with a proxy (ProxySQL, pgpool) doing the routing.',
		explainInFive: [
			'Read replicas are followers that serve reads so the primary handles writes.',
			'They copy the primary asynchronously, so they lag behind it.',
			'Reads that tolerate staleness go to a replica and scale out.',
			'A read that must be current goes to the primary.',
			'The hard part is read-your-writes: a user should not read their own stale data.',
		],
		productionFailure:
			'A user updates their profile, the next page reads from a lagging replica, and they see the old value, so they save again and again on stale data.',
	},
};

export const materializedViews: Design = {
	id: 'materialized-views',
	slug: 'materialized-views',
	title: 'Materialized views',
	lede: 'Precompute and store the result of an expensive query so reads are cheap.',
	modules: ['37', '46', '38'],
	kind: 'pattern',
	domain: 'Storage and files',
	difficulty: 'mid',
	components: [],
	patterns: ['cqrs'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A materialized view stores the result of a query, so a read returns a precomputed answer instead of running the query.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The view is refreshed when the underlying data changes, either fully or incrementally. Incremental refresh only updates the rows that changed, which keeps a large view cheap to maintain.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive refresh rebuilds the whole view on every change, which is slower than the query it replaced. Refresh incrementally and accept the staleness window, or the view becomes a bigger cost than the problem it solved.',
		},
	],
	anchors: {
		whereItRuns:
			'Postgres MATERIALIZED VIEW, Oracle and Snowflake materialized views, ClickHouse materialized views, and any precomputed table a job refreshes on a schedule.',
		explainInFive: [
			'A materialized view stores the result of a query ahead of time.',
			'A read returns the stored result instead of running the query.',
			'The view is refreshed when the underlying data changes.',
			'Incremental refresh updates only what changed, keeping a large view cheap.',
			'The hard part is the refresh: too often is costly, too rarely serves stale answers.',
		],
		productionFailure:
			'A view refreshed only nightly serves a day-old answer, and a dashboard quietly reports yesterday numbers as if they were live.',
	},
};

export const fanOut: Design = {
	id: 'fan-out',
	slug: 'fan-out',
	title: 'Fan-out on write versus read',
	lede: 'Push an item to every follower timeline at write time, or assemble the timeline at read time, and pick per case.',
	modules: ['38', '47', '37'],
	kind: 'pattern',
	domain: 'Social and feeds',
	difficulty: 'mid',
	components: [],
	patterns: ['caching-strategies'],
	graph: {
		nodes: [
			{ id: 'author', label: 'Author', role: 'client', partition: 0, note: 'Publishes a post' },
			{ id: 'write', label: 'Fan-out on write', role: 'service', partition: 1, note: 'Runs at post time' },
			{ id: 'timeline', label: 'Follower timelines', role: 'cache', partition: 2, note: 'Precomputed per follower' },
			{ id: 'read', label: 'Fan-out on read', role: 'service', partition: 1, note: 'Runs when the feed opens' },
			{ id: 'store', label: 'Posts', role: 'store', partition: 2, note: 'Stored once, read by author' },
		],
		edges: [
			{ from: 'author', to: 'write', label: 'publish', kind: 'request' },
			{ from: 'author', to: 'store', label: 'store the post', kind: 'write' },
			{ from: 'write', to: 'timeline', label: 'append to each follower', kind: 'write' },
			{ from: 'read', to: 'timeline', label: 'read timeline', kind: 'read' },
			{ from: 'read', to: 'store', label: 'pull followed authors', kind: 'read' },
		],
	},
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Fan-out on write pushes each post into every follower timeline at post time; fan-out on read assembles the timeline when the feed opens.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Write is fast to read and expensive for a large account; read is cheap to write and slow for a reader who follows many people. The usual answer is a hybrid: push for ordinary accounts, pull and merge for the few with millions of followers.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive design pushes for everyone, so one celebrity post fans out to millions of timelines at once and saturates the write path. Cap the fan-out at a follower count and switch the rest to pull.',
		},
	],
	anchors: {
		whereItRuns:
			'Redis sorted sets for timelines, Kafka or Kinesis for the fan-out stream, and a columnar store for the archive, the shape Twitter and Facebook describe.',
		explainInFive: [
			'Fan-out is how a post reaches the timelines of everyone who follows the author.',
			'On write, the post is pushed into each follower timeline as it is created.',
			'On read, the timeline is assembled from the followed authors when the feed opens.',
			'Write makes reads fast and writes heavy for a large account; read is the reverse.',
			'The hard part is the celebrity, who makes write fan-out impossible and forces a hybrid.',
		],
		productionFailure:
			'A celebrity post fans out to millions of timelines at once and saturates the write path, so the feed stalls for every user.',
	},
};

export const circuitBreaker: Design = {
	id: 'circuit-breaker',
	slug: 'circuit-breaker',
	title: 'Circuit breaker',
	lede: 'Stop calling a failing dependency after a threshold, so its failure does not cascade into yours.',
	modules: ['38', '41', '50'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['timeouts', 'retry-and-backoff'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A circuit breaker watches calls to a dependency and, once too many fail, stops sending them for a while, so the dependency is not hammered while it recovers.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'It has three states: closed (calls pass), open (calls fail fast), and half-open (a few trial calls). A success in half-open closes it again; a failure reopens it.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive breaker has no fallback, so when it opens every call fails fast and the feature is simply down. Decide what the caller does when the breaker is open: a cached answer, a default, or a clear error.',
		},
	],
	anchors: {
		whereItRuns:
			'Resilience4j and Hystrix on the JVM, Envoy and Istio outlier detection, and AWS App Mesh. Every service mesh implements a breaker per upstream.',
		explainInFive: [
			'A circuit breaker stops calling a dependency that keeps failing.',
			'It opens after a failure threshold and fails fast instead of waiting.',
			'After a cool-off, a half-open state lets a few trial calls through.',
			'A trial success closes the breaker; a failure opens it again.',
			'The hard part is what the caller returns while the breaker is open.',
		],
		productionFailure:
			'A slow dependency holds every request until it times out, threads pile up, and the caller runs out of threads, so it fails even for requests that did not need the dependency.',
	},
};

export const bulkhead: Design = {
	id: 'bulkhead',
	slug: 'bulkhead',
	title: 'Bulkhead',
	lede: 'Isolate pools of resources so one failing workload cannot exhaust the rest.',
	modules: ['38', '41', '43'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['circuit-breaker'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A bulkhead gives each workload its own pool of threads or connections, so one that misbehaves cannot consume the pool the others need.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Split the shared resource by tenant, by endpoint, or by dependency, so a slow path uses only its own slice. The cost is that idle capacity in one pool cannot serve the others.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive design shares one thread pool for every call, so a slow dependency fills it and every other call queues behind. Separate the pools, and size each by its own load, not the total.',
		},
	],
	anchors: {
		whereItRuns:
			'Separate thread pools and connection pools per dependency, Kubernetes resource limits per pod, and cell-based architectures where a tenant set runs in its own slice.',
		explainInFive: [
			'A bulkhead isolates resources so one workload cannot starve another.',
			'Each workload gets its own pool of threads or connections.',
			'A slow or failing workload exhausts only its own pool.',
			'The trade is that idle capacity is not shared across pools.',
			'The hard part is sizing each pool, since a shared pool is simpler but couples everything.',
		],
		productionFailure:
			'One slow endpoint fills the shared thread pool, and every other endpoint, including health checks, queues behind it until the service looks completely down.',
	},
};

export const retryAndBackoff: Design = {
	id: 'retry-and-backoff',
	slug: 'retry-and-backoff',
	title: 'Retry and backoff',
	lede: 'Retry a transient failure with growing, jittered delays and a cap, so retries do not become the outage.',
	modules: ['38', '40', '41'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['idempotency'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Retry a call that failed for a temporary reason, because many failures clear on their own within a moment.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Wait longer after each failure (exponential backoff) and add a random jitter, so many clients do not retry in lockstep. Cap the delay and the total attempts.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive retry is immediate and unlimited, so a struggling dependency gets a storm of retries and never recovers. Back off, cap the attempts, and only retry idempotent calls.',
		},
	],
	anchors: {
		whereItRuns:
			'The AWS SDK and Google client libraries, gRPC retry policies, Envoy retries, and HTTP Retry-After headers. Every queue consumer that redelivers is doing it.',
		explainInFive: [
			'Retry re-sends a call that failed for a temporary reason.',
			'Backoff waits longer after each failure so the dependency gets room to recover.',
			'Jitter randomises the wait so clients do not retry together.',
			'A cap on attempts and delay stops a retry from running forever.',
			'The hard part is only retrying calls that are safe to repeat.',
		],
		productionFailure:
			'A dependency slows, every client retries immediately and at once, the extra load keeps it slow, and the retries turn a small blip into a sustained outage.',
	},
};

export const timeouts: Design = {
	id: 'timeouts',
	slug: 'timeouts',
	title: 'Timeouts and deadlines',
	lede: 'Bound every call so a slow dependency cannot hold a thread or a request forever.',
	modules: ['38', '40', '41'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['retry-and-backoff'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A timeout is the longest you will wait for a call. Without one, a stuck dependency holds your thread or connection until something else breaks.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'A deadline is a timeout that travels with the request, so each hop gets less time and the whole chain finishes by one budget. Set the caller timeout just above the dependency timeout.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive default is no timeout, or one longer than the caller will wait, so the work continues after the client has given up. Bound every hop, and make the innermost the shortest.',
		},
	],
	anchors: {
		whereItRuns:
			'gRPC deadlines propagate through the call chain, HTTP clients set connect and read timeouts, and database drivers set statement timeouts. Every proxy has a timeout.',
		explainInFive: [
			'A timeout bounds how long a call may take.',
			'Without one, a slow dependency holds resources until something else fails.',
			'A deadline is a timeout that carries through the whole call chain.',
			'Each hop gets less time, so the chain finishes inside one budget.',
			'The hard part is setting them so the caller does not give up before the work stops.',
		],
		productionFailure:
			'With no timeout, a stuck dependency holds every worker thread, the pool fills, and the service stops answering requests that never even touched the stuck dependency.',
	},
};

export const backpressure: Design = {
	id: 'backpressure',
	slug: 'backpressure',
	title: 'Backpressure',
	lede: 'Signal upstream to slow down when a consumer cannot keep up, instead of buffering without limit.',
	modules: ['38', '47', '10'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['load-shedding'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Backpressure is the consumer telling the producer to slow down, so a fast producer does not overflow a slow consumer.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The signal can be a bounded queue that blocks or drops, a credit count the consumer grants, or a pull model where the consumer asks for the next item. All of them make the producer wait for room.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive design buffers everything and never signals, so memory grows until the process is killed. Bound the queue, and when it is full decide explicitly: block the producer, which is backpressure, or shed the work, which is load shedding and does not slow the producer.',
		},
	],
	anchors: {
		whereItRuns:
			'Kafka consumer lag and pause/resume, TCP flow control and the receive window, gRPC and Reactive Streams flow control, and bounded queues in any pipeline.',
		explainInFive: [
			'Backpressure lets a slow consumer tell a fast producer to slow down.',
			'Without it, the producer fills a buffer that grows without limit.',
			'A bounded queue, a credit count, or a pull model carries the signal.',
			'The producer then waits for the consumer to make room.',
			'The hard part is deciding what to do when the buffer is full.',
		],
		productionFailure:
			'A producer outruns its consumer, the in-memory queue grows unbounded, and the process is killed by the out-of-memory killer, losing everything buffered.',
	},
};

export const loadShedding: Design = {
	id: 'load-shedding',
	slug: 'load-shedding',
	title: 'Load shedding',
	lede: 'Drop or reject low-priority work under overload so the system stays up for the rest.',
	modules: ['41', '38', '50'],
	kind: 'pattern',
	domain: 'Identity and security',
	difficulty: 'senior',
	components: [],
	patterns: ['backpressure', 'rate-limiting'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Under more load than it can serve, a system sheds some work on purpose, so the requests it does serve still succeed.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Rank work by priority and shed the least important first: background jobs, then optional reads, and only then user requests. Reject with a clear status so the caller can back off and retry.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive system accepts everything and slows for everyone, so nothing finishes. Shed early and explicitly, because serving half the requests well beats serving all of them too slowly.',
		},
	],
	anchors: {
		whereItRuns:
			'Envoy and Istio load shedding, admission control in Kubernetes, priority queues at the edge, and Google SRE-style overload handling at the front door.',
		explainInFive: [
			'Load shedding drops some work when demand exceeds capacity.',
			'It keeps the served requests succeeding instead of slowing everyone.',
			'Work is ranked so the least important is shed first.',
			'Rejections carry a clear status so callers back off.',
			'The hard part is shedding early, before the queue is so deep that nothing finishes.',
		],
		productionFailure:
			'Under a traffic spike the system accepts everything, queues grow, latency climbs for all, and every request times out, so it fails completely instead of shedding a little.',
	},
};

export const rateLimiting: Design = {
	id: 'rate-limiting',
	slug: 'rate-limiting',
	title: 'Rate limiting',
	lede: 'Cap the rate of requests per client or per resource to protect the system and enforce quotas.',
	modules: ['38', '40', '46'],
	kind: 'pattern',
	domain: 'Identity and security',
	difficulty: 'mid',
	components: [],
	patterns: ['caching-strategies'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'A rate limit caps how many requests a caller may make in a window, so one caller cannot take more than their share.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Count per caller in a shared store so the limit holds across every server. A token bucket refills at a fixed rate and lets a quiet caller spend a small burst.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive limiter calls the store on every request and fails closed, so a store blip refuses all traffic. Decide the outage policy per endpoint: fail open for a cheap read, but keep a local per-server limit for an endpoint that guards a fragile dependency. Keep the check atomic so two requests cannot both spend the last token.',
		},
	],
	anchors: {
		whereItRuns:
			'Cloudflare Rate Limiting, Envoy and NGINX limit filters, Kong and AWS API Gateway usage plans, and Redis with a Lua token bucket. Stripe and GitHub publish their limits.',
		explainInFive: [
			'A rate limit caps how many requests a caller may make in a window.',
			'The count is shared across all servers so adding servers does not add allowance.',
			'A token bucket refills at a fixed rate so a quiet caller can burst.',
			'The check is a read and a take that must be atomic.',
			'The hard part is the failure mode: the limiter must not become the outage.',
		],
		productionFailure:
			'The limiter calls a shared store on every request and fails closed, so when the store has a blip every request is refused and the limiter becomes the outage.',
	},
};

export const lsmVsBtree: Design = {
	id: 'lsm-vs-btree',
	slug: 'lsm-vs-btree',
	title: 'LSM tree versus B-tree',
	lede: 'Compare the two write paths (log-structured merge with compaction against in-place page updates) and pick by read and write mix.',
	modules: ['37', '08', '32'],
	kind: 'pattern',
	domain: 'Storage and files',
	difficulty: 'senior',
	components: [],
	patterns: ['write-ahead-log'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Both store sorted keys on disk. A B-tree updates pages in place; an LSM tree appends to files and merges them later, so writes are sequential.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'The LSM write is fast because it is an append, but a read may check several files, and background compaction costs CPU and disk. The B-tree write is slower because it seeks, but a read finds the page in one path.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive choice is by reputation, but the trade is the workload: an LSM suits write-heavy ingest, a B-tree suits read-heavy point lookups. The LSM risk is compaction that cannot keep up, so reads slow and space grows.',
		},
	],
	anchors: {
		whereItRuns:
			'LSM: LevelDB, RocksDB, Cassandra, and the storage of most write-heavy stores. B-tree: PostgreSQL, MySQL InnoDB, and SQL Server. Both are the two engines behind almost every database.',
		explainInFive: [
			'LSM trees and B-trees are the two main ways a database stores sorted keys on disk.',
			'A B-tree updates pages in place and keeps the tree balanced.',
			'An LSM tree appends writes to files and merges them in the background.',
			'The LSM write is a fast append; the B-tree write is an in-place page update.',
			'The hard part is the LSM compaction: if it lags, reads and disk usage both suffer.',
		],
		productionFailure:
			'Write volume outruns compaction, so unmerged files pile up, reads slow down as they check more files, and disk fills with duplicates.',
	},
};

export const writeAheadLog: Design = {
	id: 'write-ahead-log',
	slug: 'write-ahead-log',
	title: 'Write-ahead log',
	lede: 'Persist each change to an append-only log before applying it, so a crash can be recovered.',
	modules: ['37', '08', '38'],
	kind: 'pattern',
	domain: 'Storage and files',
	difficulty: 'senior',
	components: [],
	patterns: [],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Before changing the data, write the change to a log and flush it. After a crash, replay the log to rebuild anything that was not yet applied.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Because the log is an append, it is fast and the write order is the truth. A checkpoint records how far the data file is current, so recovery replays only the tail after the last checkpoint.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive design writes to the data file and the log without ordering or flushing, so a crash loses the tail. Flush the log before acknowledging, and checkpoint so recovery does not replay the whole history.',
		},
	],
	anchors: {
		whereItRuns:
			'PostgreSQL WAL and MySQL redo log, the log in every LSM store, etcd and Raft logs, and Kafka, which is a WAL exposed as a stream. It is the durability mechanism behind most databases.',
		explainInFive: [
			'A write-ahead log records each change before it is applied.',
			'Because the log is append-only, writing it is fast and ordered.',
			'After a crash, replaying the log rebuilds unapplied changes.',
			'A checkpoint bounds recovery to the log tail since the last one.',
			'The hard part is flushing the log before acknowledging, or a crash loses the last writes.',
		],
		productionFailure:
			'The system acknowledges a write before the log is flushed, a crash follows, and the acknowledged write is gone, which breaks the promise the client was given.',
	},
};

export const multiRegion: Design = {
	id: 'multi-region',
	slug: 'multi-region',
	title: 'Multi-region and geo-distribution',
	lede: 'Place data and compute in several regions so readers are close and a region loss is survivable.',
	modules: ['38', '50', '45'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['replication', 'consistency-models'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Run the system in more than one region, so a reader is served from a nearby copy and a whole region can fail without taking the product down.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'Data is either replicated across regions, which adds cross-region write latency, or split by region, which keeps writes local but makes global reads hard. Pick per dataset.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive design writes to one region and reads from all, so a cross-region write pays the round trip on every request. Keep writes near the user, and accept that a global invariant needs a single region or a consensus group.',
		},
	],
	anchors: {
		whereItRuns:
			'Aurora Global Database, Spanner, DynamoDB global tables, and Cloudflare and Route 53 geo-routing. Every large consumer product runs multi-region.',
		explainInFive: [
			'Multi-region runs data and compute in several regions at once.',
			'A reader is served from a nearby region, which cuts latency.',
			'A region loss becomes survivable, because another region is live.',
			'Data is either replicated across regions or split by region.',
			'The hard part is a global write, which needs a single region or a consensus group.',
		],
		productionFailure:
			'Two regions accept writes to the same record during a partition, and on reconnect the copies conflict with no rule to merge them, so one region data is discarded.',
	},
};

export const failover: Design = {
	id: 'failover',
	slug: 'failover',
	title: 'Failover and disaster recovery',
	lede: 'Define how a system hands off to a standby and how much data loss (RPO) and downtime (RTO) that costs.',
	modules: ['50', '38', '41'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'senior',
	components: [],
	patterns: ['replication', 'leader-election'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Failover moves the work to a standby when the primary fails; disaster recovery is the plan for a whole-site loss.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'RPO is how much data you may lose, RTO is how long you may be down. A hot standby with synchronous replication gives a low RPO but costs more; a warm standby is cheaper and loses more.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive plan is written down and never run, so the first real failover fails on a step nobody tested. Rehearse it, and watch for split brain when the old primary returns.',
		},
	],
	anchors: {
		whereItRuns:
			'RDS and Aurora failover, Patroni for Postgres, Route 53 and Cloudflare health checks, and multi-region Kubernetes. Every SRE runbook has a failover step.',
		explainInFive: [
			'Failover hands work to a standby when the primary fails.',
			'Disaster recovery is the plan for losing a whole site.',
			'RPO is the data you may lose, RTO is the time you may be down.',
			'A hotter standby lowers both, and costs more.',
			'The hard part is a failover that has never been rehearsed, and split brain when the old primary returns.',
		],
		productionFailure:
			'A failover promotes the standby, then the old primary comes back and keeps serving, so two nodes accept writes and the data diverges.',
	},
};

export const canaryDeployment: Design = {
	id: 'canary-deployment',
	slug: 'canary-deployment',
	title: 'Canary and blue-green deployment',
	lede: 'Release to a small slice or a parallel stack first, so a bad build reaches few users and rolls back fast.',
	modules: ['41', '42', '43'],
	kind: 'pattern',
	domain: 'Infrastructure and platform',
	difficulty: 'mid',
	components: [],
	patterns: ['load-shedding'],
	levels: [
		{
			rung: 'know',
			seniority: 'mid',
			text: 'Instead of replacing everything at once, release the new version to a small slice of traffic or a parallel stack, watch it, then widen.',
		},
		{
			rung: 'deeper',
			seniority: 'senior',
			text: 'A canary sends a few percent of traffic to the new version and compares error rates and latency. Blue-green runs two full stacks and flips the router, so rollback is instant.',
		},
		{
			rung: 'production',
			seniority: 'staff',
			text: 'The naive canary watches only the average, so a regression that hits one region or one user type hides in the mix. Compare the new version against the old on the same slice, and automate the rollback.',
		},
	],
	anchors: {
		whereItRuns:
			'Kubernetes rolling and canary deployments, Flagger and Argo Rollouts, AWS CodeDeploy blue-green, and feature flags that decouple release from deploy.',
		explainInFive: [
			'A canary sends a small slice of traffic to a new version first.',
			'Blue-green runs two full stacks and flips traffic between them.',
			'Both limit the blast radius of a bad build.',
			'Rollback is a traffic shift, not a redeploy.',
			'The hard part is watching the right signal, not just the average.',
		],
		productionFailure:
			'A bad build goes to every user at once, the error rate climbs, and the only recovery is a slow redeploy while the whole site is broken.',
	},
};

/** Every pattern, in taxonomy order. The barrel concatenates products, components, patterns. */
export const patterns: Design[] = [
	replication,
	partitioning,
	consistentHashing,
	quorums,
	transactions,
	consensus,
	consistencyModels,
	capAndPacelc,
	leaderElection,
	idempotency,
	exactlyOnce,
	transactionalOutbox,
	eventSourcing,
	cqrs,
	sagas,
	twoPhaseCommit,
	deadLetterQueue,
	cachingStrategies,
	cacheInvalidation,
	cacheStampede,
	hotKeys,
	readReplicas,
	materializedViews,
	fanOut,
	circuitBreaker,
	bulkhead,
	retryAndBackoff,
	timeouts,
	backpressure,
	loadShedding,
	rateLimiting,
	lsmVsBtree,
	writeAheadLog,
	multiRegion,
	failover,
	canaryDeployment,
];
