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
		why: [
			'A single node caps both storage and read throughput, and one disk failure loses the data, so replication is the first thing added when either limit is near. PostgreSQL streaming replication, MySQL binlog replicas, and MongoDB replica sets are the same response to the same limit.',
			'A leader and its followers keep one write order, which is simpler to reason about than letting any node take a write, and it is the shape Raft, Paxos, and Zab all encode. A single writer turns a concurrency problem into a log.',
			'Asynchronous replication is the default because a write that waits for every follower moves at the speed of the slowest one, so one stalled node stalls the write for everyone. The lag is the price the design pays for that decoupling.',
			'A majority quorum rather than all copies, because waiting on every replica means a single slow or dead follower blocks the write, and three replicas is the smallest set where a majority survives one loss. That majority rule is also the commit rule inside every Raft group.',
			'Failover is where the promise is kept or broken. If the promoted node was the most lagged, the writes it never received are gone, which is why the sync mode and the replica count are a decision about how much an acknowledged write may lose.',
		],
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
		why: [
			'A single machine bounds the dataset by its disk and the write rate by its IOPS, so past that point the only way to grow is to split the data. Cassandra and DynamoDB partition by a key, MongoDB shards by a shard key, and Vitess shards MySQL, all for the same reason.',
			'The key is chosen before the data arrives and is painful to change once it is, because every row already lives where its key put it. That cost is why the key is a design decision and not a schema detail.',
			'A key that matches the common query keeps that read on one shard; a key that does not turns every such read into a fan-out that hits every shard and merges the answers, which is slower and breaks when one shard is down.',
			'Range partitioning is easy to reason about and easy to get wrong, because a monotonic key such as a timestamp parks every new write on the last shard while the rest sit idle. Hashing the key spreads those writes, at the price of cheap range scans.',
			'Rebalancing is the recurring cost. A shard that outgrows its peers has to be split and moved, and doing that while it serves traffic is its own hard problem, which is why DynamoDB and Cassandra make the partition count large and fixed and move whole partitions instead of reshaping them.',
		],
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
		why: [
			'Plain modulo hashing ties every key to the node count, so adding or losing one machine remaps nearly every key. On a cache that is a miss storm that falls through to the origin; on a store it is a shuffle that moves the whole dataset at once.',
			'The ring exists so the mapping needs no central directory. Each node computes the owner of a key from the same hash space, so a node can join or leave without a coordinator handing out a new table.',
			'Virtual nodes are there because real machines differ in size and one point on the ring gives lumpy load; placing each node at many points evens the share and makes a departure spread across several neighbours rather than dumping the whole range on one.',
			'The ring spreads keys, not traffic, so it does nothing for a single key that takes most of the requests. That gap is why a consistent-hashing layer is always paired with a hot-key answer, and why Redis Cluster keeps a fixed set of hash slots rather than a pure ring.',
		],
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
		why: [
			'Copies on unreliable nodes disagree after a partition, so the design needs a rule for when an answer counts. A majority is the smallest set that two groups cannot both hold, which is why it appears in every Raft and Paxos commit.',
			'The R plus W greater than N rule is the arithmetic of the overlap: a read set and a write set that each hold a majority must share a node. That shared node is what turns a group of flaky replicas into a store a caller can trust.',
			'The cost is latency, because a write waits for W replicas and a read for R, and both slow down as the numbers rise. Cassandra lets a caller trade that latency per query with a tunable consistency, so one table can serve a fast approximate read and a slow exact one.',
			'The tunable dial is easy to set wrong. DynamoDB does not expose it and instead offers a plain consistent-read flag per GetItem, because a caller who drops the write quorum for speed loses the overlap without noticing.',
		],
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
		why: [
			'Two writers touching the same row at once corrupt it unless the database has a unit that commits or aborts as a whole. That all-or-nothing unit is what makes a crash mid-way leave no half state, and it is the oldest idea in the relational engine.',
			'Isolation is a dial and not a fact, because every level that forbids more anomalies also removes more concurrency. PostgreSQL, MySQL, and SQL Server ship selectable levels with read-committed as the default, which is why a lost update is the surprise people meet first.',
			'The default is chosen for throughput, not for the caller, so it is a poor fit for a counter or a ledger. Two reads of a balance and two writes back vanish one debit under read-committed, which is why those need an explicit lock or a serializable check.',
			'Strong isolation has a real price across a cluster. Spanner and CockroachDB reach serializable only by paying a quorum round trip per commit, which is why they are kept where correctness outranks latency.',
			'Long transactions are the other cost. Holding locks and old row versions for a whole request is the usual reason a database slows under a busy hour, so keeping transactions short is a discipline the engine cannot enforce for you.',
		],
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
		why: [
			'A single machine has one order for free; a group of machines has none, and two partitions can each accept a write and diverge with no way to merge. Consensus is the machinery that gives the group an order, which is why it sits under every replicated log and leader election.',
			'The majority rule is the safety core. Any two majorities of the same set overlap on at least one node, so no two leaders can each commit a conflicting value, which is the property the Paxos and Raft papers exist to prove.',
			'The term or generation number is how a superseded leader is rejected, since a node that missed the election must not keep acting. Every protocol in the family, Raft, Multi-Paxos, and Zab, carries one.',
			'The cost is a round trip per commit, because every value waits for a majority to store it. That latency is why consensus groups stay small, usually three or five nodes, and off the request hot path, holding membership and configuration instead of user traffic.',
			'Real systems pick different members: Raft in etcd, Consul, and CockroachDB; Paxos in Chubby and Spanner; Zab in ZooKeeper. The choice matters less than the shared shape, a leader, a majority, and one ordered log.',
		],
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
		why: [
			'A store that says it is eventually consistent and nothing more leaves every caller to guess, and a wrong guess shows up as a bug the store never warned about. Naming the model turns an assumption into a contract the caller can code against.',
			'The models form a ladder because strength costs latency and availability. Linearizable reads behave as if there were one copy and pay for it, while causal, read-your-writes, and eventual each give up something to gain speed, so a design picks by the anomaly it cannot tolerate.',
			'The useful choice is per query, not per system. DynamoDB lets one GetItem ask for a strongly consistent read and the next a cheap eventually consistent one, which is the shape a product with both a profile edit and a public feed needs.',
			'Writing the model into the API contract is the point. If a caller cannot tell what it may assume, the model is a hope rather than a guarantee, which is why Spanner and CockroachDB advertise linearizable reads as a feature and not a default.',
		],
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
		why: [
			'A partition is rare and the choice it forces is permanent, because a store that keeps answering during a split has already promised stale reads. Deciding that up front is the only way the promise is deliberate, which is why the pick between AP and CP is made before the first request.',
			'CP stores refuse the minority so the copies cannot diverge and pay with availability during the split; AP stores keep answering and take the conflict on reconnect. Spanner and CockroachDB sit on the CP side with a quorum, while DynamoDB and Cassandra lean AP and tunable.',
			'PACELC is the part that runs every day, because even with no partition a stronger read waits for a quorum and a weaker read answers from one node. That round trip is the latency a product pays constantly, not only during a rare split.',
			'The trap is reading CAP as always on, so teams argue about it on a healthy day when nothing is partitioned. It only bites during a split, and the rest of the time the real dial is latency against consistency.',
			'A single node is CP for free by having one copy, but replication reintroduces the trade, which is why Redis Cluster, replicating asynchronously, can acknowledge a write and then lose it when a replica is promoted over an unreachable primary.',
		],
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
		why: [
			'A single writer is the simplest way to keep one order, so a group elects a node to be it. The difficulty is not the election but the detection, because a slow node and a dead node look the same across an unreliable network.',
			'A plain timeout is unsafe for that reason, since several nodes can time out together and several claim leadership. A majority requirement and a generation number are what make the extra claims lose, and they are the election core of Raft and Zab.',
			'A lease bounds how long a leader may act even if it cannot hear anyone, which is the answer to a leader that pauses. But a lease alone does not stop a stopped-the-world process from resuming after its lease expired, a hazard the Raft authors wrote about directly.',
			'The real fix is at the resource, not only the elector. A follower must reject a write that carries a stale generation, or a paused leader that wakes still writes, which is why every fencing scheme pairs a term number with a check where the write lands.',
			'The pattern shows up far from the consensus libraries. A Kafka controller, a Kubernetes leader election lease, and a PostgreSQL primary promoted by Patroni are all the same shape with different names.',
		],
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
		why: [
			'A network timeout leaves the caller certain only that it does not know the outcome, so retrying is normal rather than exceptional. Without idempotency every retry risks doing the work twice, which is why payment and messaging APIs make the retry a first-class case.',
			'The key is the mechanism, and it works only when the store enforces it. A check-then-insert lets two retries both pass the check, so the guarantee has to come from a unique constraint that makes the second write fail, which is how PostgreSQL and Stripe enforce it.',
			'Real APIs carry the key in different places for different clients: Stripe in the Idempotency-Key header, Square in a JSON field, AWS in a client token, and Kafka in a producer id plus sequence. The location differs, the idea does not.',
			'The key has to outlive any retry window and be scoped to the caller. A key that expires too soon lets a late retry run again, and a key shared across callers lets one client retry collide with another client request.',
		],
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
		why: [
			'A broker that never loses a message delivers it at least once, because an ack can be lost after the work is done. Exactly-once is therefore not a broker setting but the consumer making its own work safe to repeat, which is the only place the guarantee can be enforced.',
			'The mechanism is to key the effect and commit the record together. Store the message id with the state change and the offset in one transaction, then check the id before applying, so a replay sees the work already done and skips.',
			'The guarantee stops at the process boundary. Kafka transactions and Flink checkpoints cover work inside the system, but the moment the effect leaves as an email or a payment the broker cannot make it exactly-once, so that side effect must be idempotent and keyed on its own.',
			'The cost is bookkeeping and a bound on the dedupe window. Storing every id forever is expensive, so the window is sized to the longest redelivery, and a message older than the window can still double.',
		],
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
		why: [
			'Writing the database and publishing to the broker are two systems with no shared commit, so a crash between them loses the event or sends one for a change that did not happen. The outbox closes that gap by making the database the only place the decision is recorded.',
			'The event row lives in the same transaction as the state change, so the two can never disagree, and the publish becomes a retryable follow-up on data the database already holds. That is why the pattern is the standard answer to a lost event in a microservice.',
			'The relay is at-least-once, so the consumer has to dedupe on the event id. Publishing exactly once from a poll loop is not possible, and pretending it is is the usual way a double is shipped.',
			'Polling the outbox adds query load and a latency floor, so a change-data-capture reader that tails the outbox or the write-ahead log is the common upgrade. Debezium reading PostgreSQL or MySQL into Kafka is the shape most teams reach for.',
			'It costs a table, a relay, and the dedupe on the other side, which is the price of not having a distributed transaction span the database and the broker.',
		],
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
		why: [
			'Storing only the latest row throws away how you got there, and with it the audit trail, the ability to rebuild a read model, and the answer to what this looked like last week. Event sourcing keeps the history because the history is the thing of value.',
			'The events are the source of truth and the current row is a projection, which is what lets a new read model be built by replaying the same stream without touching the writer. Banks and ledgers have worked this way for centuries for the same reason.',
			'Immutability is the hard rule, not a preference. An event that has been written must replay forever, so a schema change is a new event type with a version and never an edit in place, or a rebuild fails on data the new code cannot read.',
			'Replaying the whole log on every read does not scale, so snapshots shorten the replay to the events since the last one. That is a performance device and not a change to the model, which is why Kafka-backed stores and EventStoreDB both offer it.',
			'The cost is operational: the log grows without bound, consumers must be replayable, and every change in the business language becomes an event that has to stay readable for years. That is why the pattern is a commitment rather than a library.',
		],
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
		why: [
			'A normalised write model is the right place to enforce the rules and the wrong shape to answer a screen that needs a dozen joins. Splitting the two lets each be built for its own job, at the cost of a projection to keep them in step.',
			'The read side is denormalised and served without joins or a lock on the write side, which is what lets reads scale apart from writes and use a different store entirely. A search index or a warehouse behind the write database is the common shape.',
			'The cost is lag. The read model is behind the write, so a user can write and then read a view that has not caught up, which the product has to handle rather than pretend away.',
			'It only pays where the read and write shapes genuinely differ. Building a view per screen multiplies the systems to keep in sync, so the pattern is reserved for the reads that are too slow or too awkward on the write model.',
			'Real systems pair a relational write store with Elasticsearch or a warehouse, kept current by Kafka or CDC, which is exactly the split the pattern names.',
		],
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
		why: [
			'A long process across services cannot hold a global lock without blocking the whole system, so the saga replaces one transaction with a series of small commits and a way to undo them. Order, booking, and payment flows are the flows it was invented for.',
			'The compensation is a new action that counteracts a step rather than a rollback, because the step already committed and other readers may have seen it. That is why a compensation can itself fail and needs its own retry and a plan for when it never succeeds.',
			'Every step and every compensation has to be idempotent, since a retry or a redelivery can run one twice. The saga state also has to be durable, or a crash mid-process restarts from the top instead of resuming at the right step.',
			'Orchestration through Temporal, Camunda, AWS Step Functions, or Azure Durable Functions makes the sequence explicit and inspectable, while choreography lets each service react to the last event. The first is easier to reason about at the cost of a coordinator to run.',
			'Because each step commits before the next runs, another service can observe a state the saga later compensates, so recovery is an attempt to converge and not a guarantee that no one saw the partial result. That is the honest cost of dropping the lock.',
		],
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
		why: [
			'Several participants committing together need one decision they all follow, and prepare-then-commit is the classic way to get it. Databases and message brokers offered it for years through the XA interface, which is where most people meet it.',
			'A participant that votes yes locks its rows and must wait, so the prepare phase buys atomicity with blocked resources. That lock is the price, and it is why the protocol works well when the coordinator is reliable and badly when it is not.',
			'The design assumes the coordinator never dies, which is the exact case it must survive. A coordinator that crashes after some participants commit leaves the rest holding locks for a decision that may never come, and the recovery record is the only thing that frees them.',
			'Permanent loss of the decision is the real hazard, since the participants block indefinitely with no safe way to guess. That is why 2PC is common inside one database, where the coordinator is recovered, and rare across services, where a saga or a consensus group is chosen instead.',
			'Raft replaced 2PC for replication precisely because it does not block on a single coordinator: a majority keeps making progress. The trade moved from a blocked cluster to a latency round trip per commit.',
		],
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
		why: [
			'A message that fails for a bad payload will fail the same way on every attempt, so retrying it forever blocks its partition and everything behind it. Moving it aside is what keeps one poison message from stopping the healthy stream.',
			'The redrive limit is the whole control. Without a maximum the broker keeps redelivering, and with no dead letter queue the operator has nowhere to look, which is why SQS encodes this as a maxReceiveCount and RabbitMQ as a dead-letter exchange.',
			'The queue is meant to be read. A dead letter queue that nobody watches is a silent pile of unprocessed work, so the alert on a non-empty queue is as much the pattern as the queue itself.',
			'Replay has to be idempotent, because a message may have partly succeeded before it failed and a second attempt can run those parts again. Kafka retry and DLT topics and SQS redrive both assume the consumer made replay safe.',
			'The cost is a place to hold work that is neither done nor lost, plus the operational habit of draining it. That is the price of not letting a bad message take the stream down with it.',
		],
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
		why: [
			'A hot read that hits the same slow store over and over wastes the store, so a copy closer to the reader removes the repeat. That is the whole argument for a cache, and it is why the pattern is about where the copy sits and not whether to have one.',
			'Who fills the cache is the first design choice, because cache-aside leaves it to the application and read-through puts it in the cache layer. The two differ in failure behaviour, which is why a library usually picks one for you.',
			'When the store is written is the second choice, and it sets the risk. Write-through keeps the two in step and pays on every write, while write-behind is faster and can lose an update the store never saw, which is where a durable log or queue becomes necessary.',
			'A cache with no bound fills with cold data and never frees memory, so writes start failing and the app falls back to the store the cache was protecting. An eviction policy such as LRU plus a TTL is what keeps it from becoming the outage.',
			'The pattern is everywhere: Redis and Memcached behind a service, Varnish and CDNs at the edge, and the kernel page cache under the file system. Each is the same trade of memory for a saved lookup.',
		],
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
		why: [
			'Once the source changes, every copy of the value is wrong, and a wrong rule serves stale data with no error to warn the caller. That silence is why invalidation is the hard half of caching and not the part you add later.',
			'The two families trade freshness for reach. A TTL expires on its own and tolerates staleness up to the window, while an explicit delete is fresher but must reach every cache that holds the key, usually through pub/sub or a change event.',
			'Ordering is the classic bug: delete the cache and then write the store, and a read between the two refills the old value, which then outlives the write. Writing the store first is the fix, and even that leaves a race a late fill can win.',
			'Versioning the key, or writing through the cache, closes the race a plain delete leaves open, and a TTL is kept as the floor that bounds any missed entry. That layering is the honest shape, since no single mechanism is enough.',
			'The reach problem is why the pattern shows up as infrastructure: Redis DEL with pub/sub to fan a delete out, CDC events that invalidate on change, and CDN purge APIs at the edge. Every cache with a TTL is doing a lazy version of the same thing.',
		],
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
		why: [
			'A hot key expires at one instant, and every caller that was being served by it misses together and rebuilds the same value, so the store sees a burst it was never sized for. The cache becomes the thing that takes the database down.',
			'The fix is to let one caller rebuild while the rest wait or read the old value, which is what a per-key lock, a lease, or stale-while-revalidate does. Redis SET NX with a TTL and CDN request coalescing are the same idea at different layers.',
			'The lock must expire. A caller that dies holding a lock with no timeout blocks every rebuild after it, so the key never refreshes and the lock itself becomes the outage, which is why a short TTL matters.',
			'The subtler case is a rebuild that outruns its lease: a second caller starts one, and the store has to reject a write whose lease token has expired, or the older rebuild overwrites the newer result. That is why a lease carries a token and not only a time.',
			'Staggering the expiries of hot keys with a little jitter keeps them from lapsing together, which is the cheap preventive half of the pattern. The reactive half is the lock, the lease, or the stale serve.',
		],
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
		why: [
			'An even spread of keys is not an even spread of traffic, because one celebrity, tenant, or product can take far more requests than the rest. That key maps to one shard, so that shard does all the work while the others idle.',
			'Adding shards does not help, which is the counterintuitive part, because the hot key still maps to one of them. The fix has to change how the key maps or how many places hold it, so it is a key-design problem and not a capacity problem.',
			'Splitting the key into sub-keys that write to different shards and summing on read, or copying it to many nodes and letting readers pick one, is the two-way answer. A write-sharded counter is the same idea for a count.',
			'Detection is the first job and the average hides it, because the fleet looks healthy while one shard burns. Sampling per key rather than per server is what finds it, and a cold key becomes hot the day a post goes viral, so the check has to run continuously.',
			'It shows up wherever a key is sharded: Redis Cluster, DynamoDB, and Cassandra all suffer it, and the operational tell is one shard at full CPU while the rest sit idle.',
		],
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
		why: [
			'Reads outnumber writes in almost every product, so serving them all from one node caps throughput well before the write path is the problem. Followers that copy the primary and answer reads are the simplest way to scale that read load.',
			'The routing rule is the whole design, because a replica lags. A read that can tolerate staleness goes to a replica and scales out, while a read that must be current, usually just after a write, has to go to the primary, which is why a proxy such as ProxySQL or pgpool sits in front.',
			'Read-your-writes is the bug that ships first: a user updates their profile, the next page reads a lagging replica, and they see the old value and save again on stale data. A fixed window on the primary is only a best effort, since a replica can lag longer than the window.',
			'The lag also decides what failover costs. A replica that is behind becomes the new primary and the writes it never received are gone, so the sync mode and the replica count are a decision about how much an acknowledged write may lose.',
			'The whole pattern shows up as an option in the managed stores, PostgreSQL streaming replicas and Aurora replicas, which is where most teams meet it before they meet the failure.',
		],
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
		why: [
			'An expensive query that runs on every read wastes the same work again and again, so storing its result once turns a heavy read into a lookup. That is the whole trade: write cost and a little staleness for a cheap repeated read.',
			'The refresh is where the cost lives, because it has to keep up with the source. A full refresh rebuilds everything and can be slower than the query it replaced, while an incremental refresh updates only the changed rows, which is what keeps a large view affordable.',
			'Incremental refresh is not as simple as the change rate, since one changed source row can touch many rows of a joined view. The number of affected view rows, not the number of edits, is what decides the refresh cost.',
			'The staleness window is a product decision and not an implementation detail. PostgreSQL, Oracle, Snowflake, and ClickHouse all store materialized views, and each makes the refresh schedule the knob that sets how far behind the answer may be.',
			'A dashboard that shows a nightly view as if it were live is worse than one that says as of last night, which is why naming the staleness is part of the pattern rather than an afterthought.',
		],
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
		why: [
			'A feed is read far more often than it is written, so pushing a post into each follower timeline makes the common operation, the read, a single lookup. That is the argument for fan-out on write, and it is why the pattern is about where the cost sits.',
			'The push is heavy for a large account, because one post fans out to every follower at once. That is the celebrity problem, and it is why the pure write model fails and a hybrid caps the fan-out and switches the biggest accounts to pull.',
			'Fan-out on read is cheap to write and slow to read for someone who follows many people, because the timeline is assembled from every followed author at open time. Merging a small ranked slice with the raw feed keeps a fresh post from being missed while ranking catches up.',
			'Real systems land on the hybrid: push for ordinary accounts, pull and merge for the few with millions of followers, with Redis sorted sets for the timelines and Kafka or Kinesis for the stream. That shape is the one Twitter and Facebook describe.',
			'The cost is the rewrite of the read path when an account crosses the cap, and the two code paths that have to stay consistent. That is the price of serving the common read in one lookup.',
		],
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
		why: [
			'A dependency that stops responding does not fail your calls, it holds them, and the held threads are what carry the failure into your service. The breaker exists to convert that wait into a fast failure before your own resources are gone.',
			'The three states are the mechanism: closed counts failures, open fails fast without calling, and half-open lets a few trial calls decide. Sizing the threshold by the dependency keeps a busy upstream from tripping on ordinary noise.',
			'A breaker with no fallback turns every open call into a failure, so the feature is simply down. Deciding what the caller returns while it is open, a cached answer, a default, or a clear error, is part of the pattern and not an afterthought.',
			'It only trips on a slow dependency if there is a timeout to turn the slowness into a failure, which is why the breaker and the timeout are always deployed together.',
			'It is a per-upstream device, so service meshes ship it: Envoy and Istio outlier detection, and Resilience4j and Hystrix on the JVM. Each implements the same three-state machine against one dependency.',
		],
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
		why: [
			'A single shared thread pool ties every call to every other, so one slow dependency fills it and every other call, including health checks, queues behind it. The bulkhead breaks that coupling, the way a ship compartment keeps one flood from sinking the vessel.',
			'Isolation is by dependency, tenant, or endpoint, so a slow path can exhaust only its own slice. The health check and the critical path are isolated first, because those are the ones that must keep working when everything else is slow.',
			'The cost is real and easy to forget: idle capacity in one pool cannot serve another, so each pool needs headroom and the total is larger than one shared pool would need. That is the price of containment.',
			'Sizing each pool by its own load rather than the fleet total is the discipline the pattern demands, which is why cell-based architectures and Kubernetes resource limits per pod are the same idea at a coarser grain.',
			'It shows up wherever a shared resource is split: separate connection pools per downstream, per-tenant cells, and pod resource limits, all trading some capacity for the guarantee that one workload cannot starve the rest.',
		],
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
		why: [
			'Most failures on a busy network are transient, so a retry recovers them without a human. The difficulty is that everyone retries at once, and a storm of immediate retries is what keeps a struggling dependency down.',
			'Backoff is what gives the dependency room, since the wait grows and the load it sees falls as it stays down. Jitter is what keeps it from a new problem, because without it every client wakes and retries in the same instant.',
			'The cap bounds the whole thing: a maximum delay and a maximum number of attempts, so a retry cannot run forever on a call that will never succeed. That bound is what separates a recovery from a loop.',
			'The retry is only safe on an idempotent call, because a retry after an unknown outcome can double the effect otherwise. Pairing the retry with a timeout and an idempotency key is the standard trio.',
			'It is built into the clients people use: the AWS and Google SDKs, gRPC retry policies, Envoy retries, and the HTTP Retry-After header, so a design usually tunes a library rather than writing the loop.',
		],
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
		why: [
			'Without a bound, a call that never returns holds its thread or connection until something else breaks, and the stuck dependency pulls down the caller. A timeout is the cheapest failure control, which is why every client, proxy, and driver has one.',
			'A deadline is the stronger form, because it travels with the request and shrinks at each hop, so the whole chain finishes inside one budget instead of each hop waiting its own full timeout. gRPC deadlines carry exactly this.',
			'The inner call must be shorter than the outer, or the caller gives up before the work stops and the resources are spent on a response no one will read. That ordering is the part teams get wrong most often.',
			'A timeout is also what makes a circuit breaker possible, because it turns a slow dependency into a failure the breaker can count. The two patterns are deployed together for that reason.',
			'The values show up everywhere: HTTP connect and read timeouts, database statement timeouts, and a timeout on every proxy. The pattern is less about writing one and more about setting a coherent set.',
		],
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
		why: [
			'A producer that outruns its consumer has only three outcomes without a signal: grow a buffer, drop work, or block. Ignoring the choice lets the buffer grow until memory is gone, which is why backpressure is about making the producer wait.',
			'The signal can be a bounded queue that blocks, a credit count the consumer grants, or a pull model where the consumer asks for the next item. The common effect is that the producer learns the consumer is behind and waits for room.',
			'Dropping when full is a different pattern, load shedding, because it returns at once and does not slow the producer. Keeping the two straight matters, since one slows the source and the other protects the server without touching the source.',
			'It is the discipline behind flow control everywhere: the TCP receive window, gRPC and Reactive Streams, and Kafka pausing a partition when the consumer lags. Each makes the fast side respect the slow side.',
			'The cost is that the producer slows, which is the point, and that the buffer has to have a size chosen deliberately. An unbounded buffer makes the decision for you, and it decides badly.',
		],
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
		why: [
			'A system at more than its capacity can still answer a subset well or slow down for everyone until nothing finishes. Load shedding takes the first option on purpose, which is why it is a decision made before the spike and not during it.',
			'The ranking is what makes it fair rather than random: background jobs first, then optional reads, and only then user requests. Under overload there is no time to rank, so the priorities have to be set in advance.',
			'The rejection has to be clear and it has to come early. A 429 or 503 with Retry-After tells the caller what happened, and shedding at the front door keeps the cost of a rejected request near zero instead of spending a thread on it.',
			'A status alone does not slow a retry, since a client can resend at once, so the caller has to apply backoff on top of the hint. That is the same backoff pattern doing the work on the other side.',
			'It is the practice behind admission control in Kubernetes, priority queues at the edge, and Envoy and Istio load shedding, and it is written into the Google SRE overload playbook. Serving half the requests well is the goal.',
		],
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
		why: [
			'One caller left unchecked can take more than its share and push the rest out, so a cap per caller is a fairness control as much as a protection. That is why it sits in front of the handler, where the identity and the route are both known.',
			'The count has to be shared, because a per-server limit lets a client multiply its allowance by the number of servers. That is the same reason the cap belongs at the edge or in the proxy, which is where Cloudflare, Envoy, and API gateways put it.',
			'A token bucket refills at a fixed rate instead of resetting on a wall-clock window, because a fixed window lets a client spend the full allowance at the end of one window and again at the start of the next. The bucket removes that double burst at the boundary.',
			'The check has to be atomic, since a read, a compute, and a write in three round trips lets two requests both spend the last token. Running the whole check as one script on the store is what closes that race.',
			'The failure policy is the part that bites: failing closed on a store blip refuses all traffic, and failing open during a spike removes the cap. Deciding per endpoint, fail open for a cheap read and keep a local limit for a fragile dependency, is the honest answer.',
		],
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
		why: [
			'The two engines are answers to the same question, how to keep sorted keys on disk, and they differ only in the write path. A B-tree updates the page a key belongs to, while an LSM tree appends and merges later, which is why write cost and read cost trade against each other.',
			'The LSM write is fast because an append is sequential, which is what a disk and an SSD both do best. The price is a read that may have to check several files, plus background compaction that spends CPU and disk to keep that count down.',
			'The B-tree read is one path to one page, which is what a read-heavy point-lookup workload wants. Its write pays a seek to update that page in place, so it suits the workload the LSM does not.',
			'The LSM risk is compaction that falls behind: unmerged files pile up, reads slow as they check more of them, and disk fills with duplicates of the same key. RocksDB, LevelDB, and Cassandra all live with that risk and expose knobs for it, which is the sign it is the hard part.',
			'Choosing by reputation is the trap, since the engines sit behind the same SQL. PostgreSQL, MySQL InnoDB, and SQL Server are B-trees; LevelDB, RocksDB, and Cassandra are LSMs, and the write and read mix of the workload is what picks between them.',
		],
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
		why: [
			'A change applied to the data file but not yet durable is lost on a crash, so the log records the change first and the data file becomes a materialised view of it. That ordering is the whole pattern, and it is the durability mechanism under most databases.',
			'The append is what makes it fast, because writing to the end of a log is sequential and cheap while updating the data file in place is a seek. The log trades space for a write path that does not stall.',
			'The flush before the acknowledgement is the rule that is easy to break and expensive to break, because an ack for a write that was never flushed is gone after a crash and breaks the promise the client was given. This is the first correctness knob in any store.',
			'A checkpoint bounds recovery, since without one a restart replays the whole history and the store is unavailable until it finishes. The PostgreSQL WAL, the MySQL redo log, and every LSM log all keep one for exactly this reason.',
			'It is everywhere a store is durable: the WAL in PostgreSQL, the redo log in MySQL, the log in every LSM store, the Raft and etcd logs, and Kafka, which is a WAL exposed as a stream.',
		],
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
		why: [
			'Distance costs latency, so a reader served from a nearby region is the point of multi-region, and a whole-region loss being survivable is the other. The price of both is the cross-region link, which sets the write latency and the consistency choices.',
			'The two shapes are replicate across regions, which adds a cross-region round trip to the write, and split by region, which keeps writes local and makes a global read hard. Most systems mix them, with local data local and shared data in one home region.',
			'Sending every write to one region and reading from all is the trap, because then every write pays the round trip and the product feels slow everywhere. Keeping writes near the user is what the design is reaching for.',
			'A global invariant is the hardest part, since two regions accepting writes to the same record during a partition create a conflict with no automatic merge. A home region or a consensus group is what gives the record one order.',
			'It shows up as a product feature in the managed stores: Aurora Global Database, Spanner, DynamoDB global tables, and the geo-routing of Cloudflare and Route 53. Each is a different point on the same trade.',
		],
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
		why: [
			'A standby that takes over only when someone runs the steps is not a plan, it is a hope, so failover is defined by two numbers the business can state: how much data may be lost and how long the product may be down. Every standby tier is a price on those two.',
			'A hotter standby lowers both and costs more, because it replicates continuously and is ready in seconds. A warm standby replicates less often, takes minutes, and loses more, which is why the tier is a budget decision as much as a technical one.',
			'The plan that has never been run is the one that fails, usually on a forgotten credential or DNS record, so rehearsing it on a schedule and timing it is part of the pattern. The failure is discovered on the first real outage otherwise.',
			'Fencing is the safety step, because a network partition can fail the health check while the old primary still accepts writes, so promoting on the check alone makes two writers. A lease, a generation number, or a fencing token has to stop the old primary from serving.',
			'It is an option in the managed stores and a runbook everywhere else: RDS and Aurora failover, Patroni for PostgreSQL, and health checks from Route 53 or Cloudflare, with the split-brain guard as the part most often left out.',
		],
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
		why: [
			'Replacing every instance at once makes the blast radius the whole product, so releasing to a slice first or to a parallel stack keeps a bad build small. That is the force behind both canary and blue-green, and the difference between them is what each optimises.',
			'A canary sends a few percent of traffic to the new version and compares it against the old, which is what proves the version on real traffic before the rollout widens. Blue-green switches all traffic at once and pays for that with a fast, clean rollback instead of a small first slice.',
			'Watching only the average hides a regression that hits one region or one user type, so comparing the new version against the old on the same slice is what makes the canary mean something. Automating the rollback is what keeps a human out of the loop under load.',
			'Data compatibility is the constraint people forget: if the new version changes the schema, a rollback leaves the old code reading data it does not understand. Backward-compatible changes are what make the rollback safe.',
			'It is built into the deployment tooling, from Kubernetes rolling and canary deployments to Flagger, Argo Rollouts, and AWS CodeDeploy blue-green, with feature flags separating the release from the deploy so the two can be controlled apart.',
		],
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
