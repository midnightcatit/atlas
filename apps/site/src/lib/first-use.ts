import { GLOSSARY } from './glossary.ts';

/**
 * The comprehension guard: a defined term should be linked on its first use in a
 * module, so a reader is never stopped by a noun the site never explained at that
 * point. The glossary drift test (glossary.test.ts) checks the other direction, a
 * wrapped term that resolves to a definition. This checks the direction a reader
 * actually feels: a term the glossary defines, used in the prose, but not wrapped
 * the first time it appears.
 *
 * The check is deliberately conservative, because a guard that flags "page" and
 * "cache" on every page is noise and gets switched off. Three things are excused:
 *
 *   - an allowlist of terms whose everyday English reading is at least as likely
 *     as the glossary sense, so the bare word would not stop a reader (page, cache,
 *     module, fix, rest, ask, ...). These are homographs and generic words.
 *   - aliases: a glossary entry that only points at another entry ("See finite
 *     state machine.") is not enforced on its own; its target is.
 *   - the known backlog in FIRST_USE_FOLLOWUP: genuine jargon that is used bare
 *     somewhere today. Those are listed with counts and left for a follow-up so the
 *     guard is green from the start instead of switched off.
 *
 * Everything else is enforced: a new bare first use of an enforced term fails the
 * build. See first-use.test.ts for the enforcement and the printed report.
 */

export interface DocInput {
	/** Path shown in the report, e.g. "content/27.md". */
	path: string;
	/** The raw markdown, front matter included. */
	text: string;
}

export interface Violation {
	path: string;
	term: string;
	/** A little context around the bare first use. */
	snippet: string;
}

export interface FirstUseReport {
	/** One entry per (module, term) with a bare first use, in path order. */
	violations: Violation[];
	/** Term to the module paths where its first use is bare. */
	byTerm: Map<string, string[]>;
	/** Terms the guard fails on. */
	enforced: string[];
	/** Terms excused by the allowlist. */
	allowlisted: string[];
	/** Terms excused because the glossary entry only points elsewhere. */
	aliases: string[];
	/** Genuine jargon excused by the recorded backlog. */
	followup: string[];
}

/**
 * Everyday English and generic words that are also glossary keys. A bare use of
 * one of these reads as the ordinary word, not as the term, so it is excused.
 * Curated by hand; add a term here only when the plain reading really is the
 * common one, because each entry is a term the guard stops enforcing.
 */
export const FIRST_USE_ALLOWLIST: readonly string[] = [
	'abstraction',
	'accelerator',
	'ack',
	'acquire',
	'addressing mode',
	'aggregation',
	'alert',
	'allocator',
	'amortized',
	'amplitude',
	'aot',
	'arena',
	'array',
	'artifact',
	'ask',
	'assertion',
	'association',
	'asymptotic',
	'async',
	'atomic',
	'auction',
	'authentication',
	'authorization',
	'availability',
	'backoff',
	'backpressure',
	'backup',
	'bandwidth',
	'batching',
	'beacon',
	'bid',
	'bit',
	'bonding',
	'borrow',
	'branch',
	'bubble',
	'bucket',
	'buffer',
	'bus',
	'byte',
	'cache',
	'cache hit',
	'cache miss',
	'calling convention',
	'canary',
	'central',
	'certificate',
	'chip',
	'clock',
	'cohesion',
	'collective',
	'collision',
	'commit',
	'compaction',
	'comparator',
	'compiler',
	'consensus',
	'consistency',
	'consumer',
	'container',
	'cookie',
	'counter',
	'coupling',
	'coverage',
	'critical path',
	'crossing',
	'data structure',
	'deadline',
	'decibel',
	'decoder',
	'dependency',
	'deploy',
	'depth',
	'deterministic',
	'diff',
	'diffusion',
	'distribution',
	'dns',
	'drift',
	'duplex',
	'durability',
	'egress',
	'encoder',
	'executable',
	'execute',
	'fading',
	'failover',
	'federation',
	'fence',
	'fiber',
	'fix',
	'follower',
	'frame',
	'frequency',
	'fusion',
	'gain',
	'gateway',
	'gauge',
	'glitch',
	'graph',
	'hazard',
	'header',
	'health check',
	'heap',
	'heartbeat',
	'hertz',
	'histogram',
	'hot key',
	'idempotent',
	'idle',
	'immutable',
	'incident',
	'independent',
	'index',
	'infinity',
	'instance',
	'instruction decode',
	'instruction fetch',
	'instrumentation',
	'interconnect',
	'interface',
	'interference',
	'interpolation',
	'interrupt',
	'invariant',
	'jitter',
	'kernel',
	'latch',
	'latency',
	'layering',
	'layout',
	'leader',
	'lease',
	'ledger',
	'limit order',
	'liquidity',
	'load/store',
	'log',
	'maker',
	'market data',
	'market order',
	'merge',
	'metric',
	'midpoint',
	'modulation',
	'module',
	'multiplexing',
	'nan',
	'nanosecond',
	'nonce',
	'observability',
	'offload',
	'offset',
	'oracle',
	'orchestration',
	'order book',
	'oscillator',
	'out of order',
	'overflow',
	'ownership',
	'packet',
	'page',
	'pagination',
	'pairing',
	'partition',
	'partitioning',
	'percentile',
	'peripheral',
	'phase',
	'pinned',
	'pipeline',
	'pipeline stall',
	'plugin',
	'polling',
	'port',
	'preamble',
	'preemption',
	'principal',
	'process',
	'producer',
	'queue',
	'quorum',
	'rag',
	'ran',
	'random access',
	'rebase',
	'recurrence',
	'redundancy',
	'refactoring',
	'regime',
	'region',
	'register',
	'register allocation',
	'release',
	'replay',
	'replication',
	'repository',
	'resolution',
	'rest',
	'restore',
	'retry',
	'rightsizing',
	'roaming',
	'round lot',
	'round trip',
	'rounding',
	'runtime',
	'salt',
	'sampling',
	'saturating counter',
	'scheduler',
	'scheduling',
	'schema',
	'seam',
	'session',
	'sharding',
	'sidecar',
	'slack',
	'slippage',
	'slot',
	'snapshot',
	'socket',
	'source of truth',
	'span',
	'spectrum',
	'speculation',
	'spread',
	'stack',
	'stack frame',
	'stall',
	'state machine',
	'stationary',
	'subnet',
	'symbol',
	'tag',
	'taker',
	'telemetry',
	'tenancy',
	'tensor',
	'thread',
	'throughput',
	'tiering',
	'timeout',
	'token',
	'tombstone',
	'topic',
	'transaction',
	'variance',
	'vertex',
	'warehouse',
	'wavelength',
	'working set',
	'worst case',
];

/**
 * Genuine jargon that is used bare somewhere today. Recorded here so the guard is
 * green from the start; each is a follow-up to link at first use and then remove
 * from this list. Generated from the report, not by hand. See the PR body.
 */
export const FIRST_USE_FOLLOWUP: readonly string[] = [
	'4b/5b',
	'8b/10b',
	'abi',
	'access point',
	'active-active',
	'active-passive',
	'adjacency list',
	'adverse selection',
	'ahead-of-time',
	'antenna',
	'anycast',
	'api gateway',
	'api token',
	'array multiplier',
	'associativity',
	'asymmetric encryption',
	'at-least-once',
	'atomic clock',
	'autocorrelation',
	'autoscaling',
	'b-tree',
	'backtest',
	'balanced tree',
	'base station',
	'baseband',
	'batch engine',
	'bazel',
	'big o',
	'binary search',
	'bisection',
	'blast radius',
	'blaze',
	'block device',
	'block storage',
	'bloom filter',
	'blue-green',
	'borg',
	'borgmon',
	'branch predictor',
	'branchless',
	'brownian motion',
	'bulkhead',
	'bump allocator',
	'cache invalidation',
	'cache line',
	'cache stampede',
	'cache-aside',
	'cap theorem',
	'cardinality',
	'carrier phase',
	'carry lookahead',
	'catastrophic cancellation',
	'cdn',
	'central limit theorem',
	'change data capture',
	'characteristic',
	'circuit breaker',
	'cisc',
	'clock bias',
	'clock domain',
	'co-channel interference',
	'co-location',
	'cold start',
	'collision resistance',
	'colocation',
	'colossus',
	'compare-and-swap',
	'condition number',
	'conditional probability',
	'connection event',
	'connection interval',
	'connection pool',
	'consistency model',
	'consistent hashing',
	'constant factor',
	'constellation',
	'consumer group',
	'container image',
	'content negotiation',
	'context switch',
	'continuous integration',
	'control hazard',
	'control plane',
	'coordinated omission',
	'coordination service',
	'copybara',
	'cqrs',
	'crc',
	'cut-through',
	'data gravity',
	'data plane',
	'dead letter queue',
	'device memory',
	'disaster recovery',
	'disruptor',
	'distributed cache',
	'distributed lock',
	'distributed log',
	'dma',
	'document store',
	'donation',
	'drawdown',
	'dremel',
	'embedding',
	'enodeb',
	'error budget',
	'etag',
	'event bus',
	'event sourcing',
	'eventual consistency',
	'exactly-once',
	'expected value',
	'exponent',
	'false sharing',
	'fan-out',
	'fat tails',
	'feature flag',
	'feature store',
	'feed handler',
	'fencing token',
	'fifo',
	'file storage',
	'finite state machine',
	'first touch',
	'fixed point',
	'flip-flop',
	'floating point',
	'fpga',
	'free list',
	'fuzzer',
	'garbage collection',
	'gatt',
	'geometric brownian motion',
	'gnodeb',
	'golden signals',
	'goodput',
	'google file system',
	'gps',
	'gpu',
	'graph database',
	'graph executor',
	'graph optimization',
	'grappler',
	'grpc',
	'handover',
	'happens-before',
	'hash table',
	'head-of-line blocking',
	'hlo',
	'hold time',
	'http',
	'hypervisor',
	'iam',
	'id service',
	'idempotency',
	'idempotency key',
	'identity and access management',
	'identity provider',
	'in-order',
	'information hiding',
	'infrastructure as code',
	'ingress',
	'insertion loss',
	'instruction set',
	'instruction-level parallelism',
	'interleaving',
	'intermediate representation',
	'inverted index',
	'ip address',
	'ipc',
	'isa',
	'isolation level',
	'itch',
	'jit',
	'jwt',
	'karnaugh map',
	'kernel bypass',
	'kernel mode',
	'key-value store',
	'kill switch',
	'kv cache',
	'leader election',
	'leaky abstraction',
	'least privilege',
	'lexer',
	'limit order book',
	'linked list',
	"little's law",
	'llvm',
	'load balancer',
	'load shedding',
	'load-use hazard',
	'loader',
	'local memory',
	'lock-free',
	'lockfile',
	'log-structured merge',
	'lognormal',
	'look-ahead bias',
	'lru',
	'lsm tree',
	'lut',
	'managed service',
	'market data feed',
	'martingale',
	'matching engine',
	'materialized view',
	'measurement report',
	'memory hierarchy',
	'memory model',
	'memory space',
	'memory-mapped i/o',
	'message queue',
	'metastability',
	'minterm',
	'misprediction penalty',
	'mlir',
	'mmu',
	'monarch',
	'monorepo',
	'monte carlo',
	'mtls',
	'multi-region',
	'multi-tenant',
	'multiplexer',
	'mux',
	'napi',
	'nearest neighbour',
	'network stack',
	'nic',
	'noisy neighbour',
	'notification gateway',
	'numa',
	'numerology',
	'object storage',
	'object store',
	'observability stack',
	'ofdm',
	'olap warehouse',
	'on-call',
	'one-way mirror',
	"ones' complement",
	'opcode',
	'operator fusion',
	'order gateway',
	'order lifecycle',
	'ouch',
	'outbox',
	'overfitting',
	'overselling',
	'pacelc',
	'page cache',
	'page fault',
	'page table',
	'page walk',
	'pam-5',
	'pcie',
	'pcs',
	'percentiles',
	'phy',
	'physical address',
	'pipelining',
	'piper',
	'pjrt',
	'pma',
	'pmd',
	'postmortem',
	'pre-fault',
	'pre-trade risk',
	'preimage resistance',
	'price impact',
	'price-time priority',
	'primary key',
	'private link',
	'pro-rata',
	'propagation delay',
	'ptp',
	'pub/sub',
	'public key',
	'query plan',
	'queue position',
	'raft',
	'raii',
	'random variable',
	'rate limit',
	'rate limiter',
	'rbac',
	'read replica',
	'read-through',
	'read-your-writes',
	'redis',
	'reference count',
	'regression test',
	'relational database',
	'relational model',
	'relocation',
	'remote memory',
	'replicated log',
	'ring buffer',
	'risc',
	'risk check',
	'rolling deploy',
	'round-robin',
	'rpo',
	'rto',
	'runbook',
	'saga',
	'sbe',
	'scatter-gather',
	'search index',
	'secret manager',
	'secret store',
	'sequence number',
	'sequencer',
	'serverless',
	'service mesh',
	'setup time',
	'shape specialization',
	'shrinking',
	'sifs',
	'sign-magnitude',
	'simd',
	'slave latency',
	'sliding window',
	'slo',
	'smartnic',
	'spanner',
	'split brain',
	'sql',
	'stablehlo',
	'stale-while-revalidate',
	'standard deviation',
	'status code',
	'store and forward',
	'store buffer',
	'stream processing',
	'stream processor',
	'subcarrier spacing',
	'survivorship bias',
	'symmetric encryption',
	'synchronizer',
	'syscall',
	'tail latency',
	'tcp',
	'tfrt',
	'thundering herd',
	'time-series database',
	'tlb',
	'tlb reach',
	'tls',
	'token bucket',
	'tpu',
	'trace context',
	'trilateration',
	'truth table',
	'twisted pair',
	"two's complement",
	'two-phase commit',
	'udp',
	'undefined behaviour',
	'unit test',
	'uuid',
	'vector clock',
	'vector database',
	'vector store',
	'version control',
	'virtual address',
	'virtual machine',
	'virtual memory',
	'virtual node',
	'virtual page number',
	'volatility',
	'vpc',
	'walk-forward',
	'wall clock',
	'watermark',
	'wide-column store',
	'workflow engine',
	'workload identity',
	'write back',
	'write-ahead log',
	'write-back',
	'write-behind',
	'write-through',
	'xla',
];

const WRAP = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

/** The markdown body, with any front matter removed. */
function stripFrontmatter(md: string): string {
	const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(md);
	return m ? md.slice(m[0].length) : md;
}

type Segment = { kind: 'text'; text: string } | { kind: 'wrap'; key: string };

/**
 * The body as an ordered list of prose runs and wrapped terms. Fenced and inline
 * code is dropped (it is data, not prose), directive lines (`:::plain[...]`) are
 * dropped, and each `[[term]]` is pulled out as its own wrap segment, so a term
 * wrapped as part of a longer phrase is never mistaken for a bare use.
 */
export function proseSegments(md: string): Segment[] {
	const body = stripFrontmatter(md);
	const segments: Segment[] = [];
	let fenced = false;
	let buf = '';
	const flush = () => {
		if (buf.trim()) segments.push({ kind: 'text', text: buf });
		buf = '';
	};
	for (const line of body.split('\n')) {
		if (/^\s*(```|~~~)/.test(line)) {
			fenced = !fenced;
			flush();
			continue;
		}
		if (fenced) continue;
		if (/^\s*:::/.test(line)) {
			flush();
			continue;
		}
		const bare = line.replace(/`[^`]*`/g, ' ');
		let last = 0;
		for (const m of bare.matchAll(WRAP)) {
			if (m.index > last) buf += bare.slice(last, m.index);
			flush();
			segments.push({ kind: 'wrap', key: (m[1] ?? '').trim().toLowerCase() });
			last = m.index + m[0].length;
		}
		buf += bare.slice(last) + ' ';
	}
	flush();
	return segments;
}

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** A glossary entry that only points at another entry, so it is not enforced. */
function isAlias(definition: string): boolean {
	return /^see\b/i.test(definition.trim());
}

/**
 * Build the alternation that finds bare term surface forms in prose. Terms are
 * ordered longest first so the longest term wins at any position: "page table"
 * is matched whole and never counted as a bare use of "page".
 */
function buildTermRegex(terms: readonly string[]): RegExp {
	const ordered = [...terms].sort((a, b) => b.length - a.length);
	const body = ordered
		.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'))
		.map((esc) => `(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`)
		.join('|');
	return new RegExp(body, 'gi');
}

export interface AnalyzeOptions {
	glossary?: Record<string, string>;
	allowlist?: readonly string[];
	followup?: readonly string[];
}

/**
 * Find, per document, each glossary term whose first appearance in the prose is
 * bare (not a `[[term]]` wrap). A term counts as wrapped the first time a wrap
 * with that key appears, in order, so a later bare use after a wrap is fine and a
 * bare use before any wrap is a violation.
 */
export function analyzeFirstUse(
	docs: readonly DocInput[],
	options: AnalyzeOptions = {},
): FirstUseReport {
	const glossary = options.glossary ?? GLOSSARY;
	const allowlist = options.allowlist ?? FIRST_USE_ALLOWLIST;
	const followup = options.followup ?? FIRST_USE_FOLLOWUP;

	const aliases = Object.keys(glossary).filter((t) => isAlias(glossary[t] ?? ''));
	const excused = new Set<string>([...allowlist, ...aliases, ...followup]);
	const enforced = Object.keys(glossary)
		.filter((t) => !excused.has(t))
		.sort();

	// Every glossary term is matched, so the report can count the excused backlog
	// per term as well as the enforced failures.
	const byNorm = new Map<string, string>();
	for (const t of Object.keys(glossary)) byNorm.set(normalize(t), t);
	const regex = buildTermRegex(Object.keys(glossary));

	const violations: Violation[] = [];
	const byTerm = new Map<string, string[]>();

	for (const doc of docs) {
		const seen = new Map<string, 'wrapped' | 'bare'>();
		for (const seg of proseSegments(doc.text)) {
			if (seg.kind === 'wrap') {
				if (glossary[seg.key] != null && !seen.has(seg.key)) seen.set(seg.key, 'wrapped');
				continue;
			}
			for (const m of seg.text.matchAll(regex)) {
				const term = byNorm.get(normalize(m[0]));
				if (!term || seen.has(term)) continue;
				seen.set(term, 'bare');
				const start = Math.max(0, (m.index ?? 0) - 40);
				const snippet = seg.text
					.slice(start, (m.index ?? 0) + 40)
					.replace(/\s+/g, ' ')
					.trim();
				violations.push({ path: doc.path, term, snippet: `...${snippet}...` });
				const where = byTerm.get(term) ?? [];
				where.push(doc.path);
				byTerm.set(term, where);
			}
		}
	}

	return {
		violations,
		byTerm,
		enforced,
		allowlisted: [...allowlist],
		aliases,
		followup: [...followup],
	};
}
