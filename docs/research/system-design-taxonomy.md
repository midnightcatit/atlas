# System design taxonomy

This is the definitive list the design section is built from. Every product page, every
component drill-down, and every pattern page reads its shape from here, so the list aims to be
complete rather than tidy. If a source teaches a design, a component, or a pattern and a serious
engineer would need it, it is in.

The document has five parts:

1. Product designs: whole systems you reason about on a whiteboard (about 48).
2. Component designs: the building blocks a product page hand-waves (32, and growing).
3. Patterns: cross-cutting ideas that are not nodes (36).
4. The tag vocabulary: domains, the difficulty rubric, and the kind values.
5. A delta table against what we have today (the twelve entries in
   `packages/curriculum/src/designs.ts` and the lists in `docs/PLAN.md` section 7.16).

It ends with the counts and the gaps the sweep turned up.

## How this was assembled

Sources, in the order they were read:

- **DDIA**: Kleppmann, *Designing Data-Intensive Applications* (2018). Read for chapter and
  section structure only, via its table of contents. It gives the primitives (replication,
  partitioning, transactions, consensus, batch, stream) and the storage-engine comparisons.
- **Xu**: Alex Xu, *System Design Interview* (2020). Read for its chapter structure. It gives the
  building blocks (rate limiter, consistent hashing, key-value store, id generator) and the
  product designs (URL shortener, web crawler, notification, news feed, chat, autocomplete,
  YouTube, Drive). Note: the file in the source folder is titled "Second Edition" but its
  contents are the 2020 first volume, twelve design chapters.
- **CtCI**: McDowell, *Cracking the Coding Interview* (2015). A data-structures-and-algorithms
  source, not a system design one. Noted and set aside; its "System Design and Scalability"
  chapter is the only overlap and it is thin.
- **HI**: Hello Interview, *System Design in a Hurry* (hellointerview.com/learn/system-design).
  Read for the course navigation, one problem breakdown (Bitly), one deep dive (Kafka), and one
  pattern page (Scaling Reads). It gives the delivery framework, the level expectations, and a
  large problem list.
- **Fowler-DS**: Fowler and Joshi, *Patterns of Distributed Systems* (2023). The distributed
  primitives: write-ahead log, leader and followers, quorum, Paxos, leases, and more.
- **Fowler-EAA**: Fowler, *Patterns of Enterprise Application Architecture* (2003). The
  application-layer patterns: unit of work, data mapper, repository, and the rest.
- **microservices.io**: Chris Richardson's pattern language for microservices: saga, CQRS, event
  sourcing, outbox, circuit breaker, API gateway, service discovery.
- **Azure**: Microsoft's Cloud Design Patterns catalog. A technology-agnostic pattern list that
  overlaps Fowler's and adds the messaging and reliability patterns.
- **Provider catalogues**: AWS, Google Cloud, Azure, and Cloudflare product pages, read to name
  the real services behind each component.

The provider documentation is current where a 2018 book is not, so a component names the modern
service (R2, DynamoDB, Flink) even when the pattern itself is old.

---

## 1. Product designs

A product design is a whole system: requirements first, then the API, the data model, the
scaling, and the failure modes. Each row carries a one-line problem, a domain, and a difficulty
(see section 4 for what the difficulty means here).

The list draws on three sources. From Xu (2020) come rate limiter, consistent hashing, key-value
store, id generator, URL shortener, web crawler, notification, news feed, chat, autocomplete,
YouTube, and Drive. From Hello Interview come the rest of its 34 problem breakdowns (Dropbox,
Gopuff, Ticketmaster, Tinder, LeetCode, WhatsApp, FB Live Comments, Top-K, Uber, Ad Click
Aggregator, FB Post Search, Yelp, Instagram, Strava, distributed cache, online auction, job
scheduler, Google News, camelcamelcamel, payment, metrics, chess, ChatGPT, flash sale). The
remaining designs (live streaming, exchange, wallet, leaderboard, and the like) are named in PLAN
7.16 or are the canonical questions the wider field teaches. Names in parentheses are the product
a reader has heard of.

| # | Design | One-line problem | Domain | Difficulty |
|---|--------|------------------|--------|-----------|
| 1 | URL shortener (Bitly) | Map a long URL to a short code and redirect fast at extreme read volume. | Infrastructure and platform | entry |
| 2 | Key-value store | Build a distributed map with tunable consistency, from a single node to a replicated cluster. | Infrastructure and platform | senior |
| 3 | Unique ID generator | Mint ids that no other node will mint, without a central round trip, that still sort by time. | Infrastructure and platform | mid |
| 4 | Distributed cache | Serve hot reads from a sharded, replicated in-memory layer with eviction and invalidation. | Infrastructure and platform | senior |
| 5 | Rate limiter | Hold a caller to a budget across many servers, where the counter is shared and the clock is not. | Infrastructure and platform | entry |
| 6 | Web crawler | Copy a moving web without overloading the sites or fetching the same page twice. | Infrastructure and platform | mid |
| 7 | Distributed message queue | Store an ordered, durable, replayable stream that many consumers read independently. | Infrastructure and platform | senior |
| 8 | Object store (S3) | Store immutable blobs under a key, durable and cheap, with no database in the path. | Storage and files | senior |
| 9 | Notification system | Fan one event out to millions over channels you do not control, without losing or doubling a delivery. | Messaging and realtime | mid |
| 10 | Chat service (WhatsApp) | Deliver messages in order, once, to clients that go offline and come back over connections that drop. | Messaging and realtime | senior |
| 11 | News feed | Fan a post out to millions of followers, most of whom are not online, without reading everything on read. | Social and feeds | mid |
| 12 | Photo feed (Instagram) | Upload photos and serve a fresh, ranked feed to a huge read-heavy audience. | Social and feeds | mid |
| 13 | Activity feed (Strava) | Ingest activities and show a social feed and leaderboards over them. | Social and feeds | mid |
| 14 | Distributed counter | Count likes or views at high write volume without a single hot row. | Social and feeds | mid |
| 15 | Search autocomplete | Answer a keystroke with the top completions before the user types the next key. | Search and discovery | mid |
| 16 | Web search engine | Crawl, index, and rank the web, then answer queries in milliseconds. | Search and discovery | senior |
| 17 | Post search (FB Post Search) | Index a stream of posts and search them with filters and ranking. | Search and discovery | mid |
| 18 | News aggregator (Google News) | Gather news from many sources, dedupe it, and rank it per reader. | Search and discovery | mid |
| 19 | Video streaming (YouTube) | Upload, transcode, store, and stream video to billions of views. | Media and streaming | senior |
| 20 | Live streaming (Twitch) | Ingest live video and fan it out to viewers at low latency. | Media and streaming | senior |
| 21 | File storage and sync (Drive, Dropbox) | Store files and keep many devices in sync without losing edits or clobbering them. | Storage and files | mid |
| 22 | Ride-hailing (Uber) | Match riders to nearby drivers and track trips in real time. | Geo and location | senior |
| 23 | Proximity service (Yelp) | Find nearby places ranked by distance and relevance. | Geo and location | mid |
| 24 | Maps routing (Google Maps) | Compute routes over a huge road graph with live traffic. | Geo and location | senior |
| 25 | Local delivery (Gopuff) | Dispatch orders to nearby couriers and track them to the door. | Geo and location | mid |
| 26 | Matching (Tinder) | Recommend nearby candidates and record swipes at scale. | Social and feeds | mid |
| 27 | Ticketing (Ticketmaster) | Sell a seat to exactly one buyer under a flash crowd. | Commerce and payments | senior |
| 28 | Online auction | Run time-boxed bidding with strict ordering and fairness. | Commerce and payments | senior |
| 29 | Payment system | Move money exactly once between two ledgers, where a duplicate is a loss and a retry is normal. | Commerce and payments | senior |
| 30 | Stock exchange (Robinhood) | Match orders and settle trades with strict ordering. | Commerce and payments | senior |
| 31 | Flash sale | Sell limited stock to a stampede without overselling. | Commerce and payments | senior |
| 32 | E-commerce storefront | Serve a catalog, a cart, and a checkout at scale. | Commerce and payments | mid |
| 33 | Hotel and travel booking | Search availability and reserve rooms without double-booking. | Commerce and payments | mid |
| 34 | Digital wallet | Hold balances and move money between accounts and to banks. | Commerce and payments | mid |
| 35 | Price tracking (camelcamelcamel) | Watch many product pages and alert users on price drops. | Analytics and metrics | mid |
| 36 | Metrics monitoring | Ingest millions of samples a second, keep the recent ones hot, and alert on them. | Analytics and metrics | mid |
| 37 | Ad click aggregator | Count and bill billions of ad clicks in near real time. | Analytics and metrics | mid |
| 38 | Top-K heavy hitters | Find the most frequent items in a huge stream. | Analytics and metrics | mid |
| 39 | Analytics pipeline and warehouse | Ingest events and answer analytical queries over all history. | Analytics and metrics | senior |
| 40 | Job scheduler | Run millions of jobs on time with at-least-once execution. | Scheduling and jobs | senior |
| 41 | Collaborative editing (Google Docs) | Let many editors change one document at once and converge. | Productivity and collaboration | senior |
| 42 | Collaborative whiteboard (Figma) | Run a real-time multiplayer canvas with presence and conflict resolution. | Productivity and collaboration | senior |
| 43 | Online judge (LeetCode) | Run untrusted code safely and score it under load. | Productivity and collaboration | mid |
| 44 | AI chatbot (ChatGPT) | Serve streaming model completions with conversation state and rate limits. | AI and machine learning | senior |
| 45 | Recommendation and ranking | Score and rank items for a user in real time. | AI and machine learning | senior |
| 46 | Online chess | Match players, enforce the rules, and keep game state consistent. | Gaming | mid |
| 47 | Leaderboard | Rank millions of players by score in real time. | Gaming | mid |
| 48 | Multiplayer game server | Run authoritative real-time game state for many players. | Gaming | senior |

Count: **48 product designs.**

A few of these double as interview questions about infrastructure (key-value store, distributed
cache, message queue, object store, id generator). They stay in this list because Xu and Hello
Interview pose them as designs, and they map to the matching component in section 2.

---

## 2. Component designs

A component design is what a product page hand-waves. It answers one node of a design: what it is,
why it matters, and the real services a reader has heard of. Each product page links its nodes here,
so this is the bridge from a system you understand to the parts you did not.

The component list is built from DDIA's storage and processing primitives (the stores and engines,
chapters 3, 10, and 11), Xu's building blocks (cache, queue, id service, chapters 1 and 6), Hello
Interview's key technologies (Redis, Kafka, Elasticsearch, Temporal, and the rest), and the
provider catalogues for the real service names.

| # | Component | What it is | Why it matters | Real services |
|---|-----------|------------|----------------|---------------|
| 1 | Cache (in-memory) | Stores hot key-value data in RAM so a read never touches disk. | Turns a millisecond disk or network read into a microsecond memory read and absorbs read spikes. | Redis, Memcached, Valkey |
| 2 | Distributed cache | A cache spread across many nodes with partitioning and replication. | One machine's RAM is finite; sharding scales capacity and throughput and survives a node loss. | Redis Cluster, Memcached fleet, Amazon ElastiCache, GCP Memorystore |
| 3 | Message queue | A buffer that holds messages until a worker pulls and processes them. | Decouples producer from consumer, smooths bursts, and gives retry and dead-letter handling. | Amazon SQS, RabbitMQ, ActiveMQ, Cloudflare Queues |
| 4 | Distributed log (event stream) | An append-only, partitioned, replayable sequence of records. | A durable ordered log that many consumers read independently and replay from any offset. | Apache Kafka, Amazon Kinesis, Apache Pulsar, Redpanda, Cloudflare K2 |
| 5 | Stream processor | Computes over unbounded event streams with windows and joins. | Turns a firehose into live aggregates and alerts without waiting for a batch. | Apache Flink, Kafka Streams, Spark Structured Streaming, GCP Dataflow |
| 6 | Batch engine | Processes bounded datasets in parallel across a cluster. | The workhorse for large offline jobs, backfills, and reporting over all history. | Apache Spark, Hadoop MapReduce, Amazon EMR, GCP Dataproc |
| 7 | Change data capture | Reads a database's write-ahead log and republishes each change as an event. | Keeps derived stores and search indexes in sync without risky dual writes. | Debezium, AWS DMS, DynamoDB Streams, GCP Datastream |
| 8 | Relational database (OLTP) | Stores rows in tables with SQL, joins, and ACID transactions. | The default for data that needs constraints, relations, and correctness. | PostgreSQL, MySQL, Amazon Aurora, Google Cloud SQL, CockroachDB |
| 9 | Key-value store | Maps a key to an opaque value with very low latency. | The simplest store to scale horizontally, and the base for sessions, carts, and profiles. | DynamoDB, Redis, Riak, etcd, Cloudflare KV |
| 10 | Wide-column store | Stores rows keyed by partition and clustering columns, tuned for huge write volume. | Handles write-heavy, time-ordered data at a scale a single relational node cannot. | Apache Cassandra, ScyllaDB, HBase, Google Bigtable |
| 11 | Document store | Stores self-contained JSON-like documents queried by field. | Fits evolving, nested data without joins and maps naturally to an API object. | MongoDB, Firestore, CouchDB, Amazon DocumentDB |
| 12 | Graph database | Stores nodes and edges and traverses relationships directly. | Answers multi-hop relationship queries (friends-of-friends, fraud rings) that join-heavy SQL handles poorly. | Neo4j, Amazon Neptune, JanusGraph |
| 13 | Search index | An inverted index from terms to documents, with ranking. | Powers full-text and faceted search that a relational `LIKE` cannot do at scale. | Elasticsearch, OpenSearch, Apache Solr, Meilisearch |
| 14 | Object store | Stores immutable blobs (files, images, video) under a key, reached over HTTP. | Cheap, durable, effectively unlimited storage for large binary data, off the database. | Amazon S3, Cloudflare R2, Google Cloud Storage, Azure Blob Storage, MinIO |
| 15 | CDN | A global network of edge caches that serves static and cached content near the user. | Cuts latency and origin load by terminating requests close to the reader. | Cloudflare CDN, Amazon CloudFront, Fastly, Akamai |
| 16 | Load balancer | Spreads incoming connections across a pool of healthy servers. | One server is a single point of failure and a throughput ceiling; the balancer adds capacity and health-based failover. | AWS ALB/NLB, NGINX, HAProxy, Envoy, Cloudflare Load Balancing |
| 17 | API gateway | The single entry point that routes, authenticates, rate limits, and composes APIs. | Centralizes cross-cutting concerns (auth, quotas, versioning) so services do not each reimplement them. | Kong, AWS API Gateway, Apigee, NGINX, Cloudflare API Shield |
| 18 | Rate limiter | Caps how many requests a client may make in a window. | Protects shared resources from abuse and overload and enforces fair use and quotas. | Redis (token bucket), Cloudflare Rate Limiting, Envoy, AWS API Gateway |
| 19 | Coordination service and service discovery | A small, strongly consistent cluster holding membership, configuration, and election. | Gives every node one agreed view of who is alive and who leads, the basis for consensus. | ZooKeeper, etcd, Consul, Kubernetes API |
| 20 | Distributed lock | A mutex that works across machines, held with a lease and a fencing token. | Lets one worker own a critical section (a cron tick, a resource) without two owners. | etcd, ZooKeeper, Redis (Redlock), Chubby |
| 21 | Distributed counter and ID service | Mints unique, roughly ordered identifiers across many nodes. | Avoids a central round trip per id and gives sortable keys for time-ordered data. | Snowflake, Redis `INCR`, UUID/ULID, Sonyflake |
| 22 | Scheduler and orchestrator | Places workloads on machines, restarts them, and runs jobs on a schedule. | Runs a fleet of containers and cron jobs with health checks and rolling updates. | Kubernetes, HashiCorp Nomad, Apache Mesos, Apache Airflow, Cloudflare Workflows |
| 23 | Workflow engine (durable execution) | Runs long, multi-step processes as code that survives crashes and retries. | Makes multi-step business flows reliable without hand-rolled state machines. | Temporal, AWS Step Functions, Cadence, Apache Airflow |
| 24 | Service mesh | A sidecar proxy layer that handles service-to-service traffic, mTLS, retries, and telemetry. | Gives uniform reliability and security policy across services without changing app code. | Istio, Linkerd, Envoy, Consul Connect |
| 25 | Time-series database | Stores timestamped numeric samples and answers range and rollup queries. | Metrics have a shape (append-heavy, time-ranged) that relational stores handle badly. | InfluxDB, Prometheus, TimescaleDB, Amazon Timestream |
| 26 | OLAP warehouse | A columnar store built for large analytical scans and aggregations. | Answers "over all history" questions that would crush a row store. | Snowflake, Google BigQuery, Amazon Redshift, ClickHouse, Databricks |
| 27 | Vector database | Stores embedding vectors and finds nearest neighbours by similarity. | The index behind semantic search, recommendations, and retrieval for AI. | Milvus, Pinecone, Weaviate, pgvector, Cloudflare Vectorize |
| 28 | Feature store | A served, versioned repository of ML features shared by training and inference. | Stops train/serve skew and stops every model recomputing the same features. | Feast, Tecton, Amazon SageMaker Feature Store, Vertex AI Feature Store |
| 29 | Secret manager | Stores and injects credentials, keys, and tokens with audit and rotation. | Keeps secrets out of code and config and controls who can read them. | HashiCorp Vault, AWS Secrets Manager, GCP Secret Manager, Azure Key Vault |
| 30 | Identity and access management | Authenticates users, issues tokens, and authorizes what they may do. | Every multi-user system needs one trusted source of identity and permissions. | Auth0, Okta, Microsoft Entra ID, Keycloak, AWS IAM, OAuth2/OIDC |
| 31 | Observability stack | Collects metrics, logs, and traces and lets you query and alert on them. | You cannot operate a distributed system you cannot see inside. | Prometheus, Grafana, OpenTelemetry, Jaeger, Datadog, Amazon CloudWatch |
| 32 | Notification gateway | Fans a message out to push, email, SMS, and in-app channels through provider APIs. | Delivery over channels you do not control needs per-channel retries and receipts. | APNs, Firebase Cloud Messaging, Twilio, Amazon SES/SNS |

Count: **32 component designs.**

Every component in PLAN 7.16 is covered. Added because the sources show they are missing: graph
database, message queue as distinct from the log, distributed lock, service discovery folded into
coordination, rate limiter, observability stack, and the notification gateway.

---

## 3. Patterns

A pattern is a cross-cutting idea, not a node. Patterns are the cheapest pages to write and the
most reused, so the sweep runs wide. The plan's starting set is marked with an asterisk. The
groups below name their sources: DDIA and Fowler's *Patterns of Distributed Systems* for the
distributed core and the storage engines, microservices.io and the Azure catalog for the messaging,
correctness, and resilience groups, and the plan itself for the rest.

### Distributed data core

| # | Pattern | One line |
|---|---------|----------|
| 1 | Replication * | Copy data across nodes so a read survives a loss and scales past one machine. |
| 2 | Partitioning (sharding) * | Split data across nodes so the working set is not bounded by one machine. |
| 3 | Consistent hashing * | Map a key to a node so adding or losing a node moves a little data, not all of it. |
| 4 | Quorums | Require a majority of replicas to agree before a read or write counts, to bound staleness and split brain. |
| 5 | Transactions and isolation * | Group reads and writes into one all-or-nothing unit and pick the isolation level that hides the anomalies you cannot accept. |
| 6 | Consensus | Get a set of unreliable nodes to agree on one value or one order, the basis of leader election and replicated logs. |
| 7 | Consistency models * | Name the promise a system makes about what a reader sees (linearizable, causal, read-your-writes) so callers know what to expect. |
| 8 | CAP and PACELC * | Trade consistency against availability under a partition, and latency against consistency when there is none. |
| 9 | Leader election and failure detection | Choose one node to coordinate and detect when it stops, using heartbeats, leases, or a generation number. |

Sources: DDIA chapters 5, 6, 7, and 9 (replication, partitioning, transactions, consensus);
Fowler-DS (quorums, leader and followers, lease, generation clock, heartbeat).

### Messaging and correctness

| # | Pattern | One line |
|---|---------|----------|
| 10 | Idempotency * | Make an operation safe to repeat, so a retry or a redelivery cannot apply it twice. |
| 11 | Exactly-once delivery * | Combine idempotency and a transaction so each message takes effect once, even across crashes. |
| 12 | Transactional outbox | Write the state change and the event to send in one local transaction, then publish from the outbox, so neither is lost. |
| 13 | Event sourcing | Persist state as an append-only sequence of events and derive the current state by replay. |
| 14 | CQRS | Separate the write model from one or more read models, each shaped for its own query. |
| 15 | Sagas * | Coordinate a long multi-service transaction as a sequence of local steps with compensating actions. |
| 16 | Two-phase commit * | Commit across several nodes atomically with a prepare phase and a commit phase, at the cost of blocking on failure. |
| 17 | Dead letter queue | Park messages that fail processing repeatedly so they do not block the healthy path and can be inspected. |

Sources: microservices.io (outbox, event sourcing, CQRS, saga, idempotent consumer); Azure
(compensating transaction, idempotent consumer, publisher-subscriber); DDIA chapter 9 (two-phase
commit) and chapter 11 (event sourcing, CDC).

### Reads and caching

| # | Pattern | One line |
|---|---------|----------|
| 18 | Caching strategies * | Choose where the cache sits and who fills it: cache-aside, read-through, write-through, write-behind. |
| 19 | Cache invalidation | Decide when a cached value is stale and remove or refresh it, the hard half of caching. |
| 20 | Cache stampede and thundering herd | Stop many callers from rebuilding the same expired entry at once, with a lock, a lease, or stale-while-revalidate. |
| 21 | Hot keys and hot partitions | Spread or replicate the few keys taking most of the traffic so one shard does not melt. |
| 22 | Read replicas | Serve reads from followers to lift read throughput and cut latency, accepting replication lag. |
| 23 | Materialized views | Precompute and store the result of an expensive query so reads are cheap. |
| 24 | Fan-out on write versus read | Push an item to every follower's timeline at write time, or assemble the timeline at read time, and pick per case. |

Sources: Hello Interview (Scaling Reads pattern, cache-aside and read replicas); Azure (cache-aside,
materialized view, index table); DDIA chapter 5 (replication lag, read-your-writes) and chapter 6
(hot spots).

### Resilience and traffic

| # | Pattern | One line |
|---|---------|----------|
| 25 | Circuit breaker | Stop calling a failing dependency after a threshold, so its failure does not cascade into yours. |
| 26 | Bulkhead | Isolate pools of resources so one failing workload cannot exhaust the rest. |
| 27 | Retry and backoff | Retry a transient failure with growing, jittered delays and a cap, so retries do not become the outage. |
| 28 | Timeouts and deadlines | Bound every call so a slow dependency cannot hold a thread or a request forever. |
| 29 | Backpressure * | Signal upstream to slow down when a consumer cannot keep up, instead of buffering without limit. |
| 30 | Load shedding | Drop or reject low-priority work under overload so the system stays up for the rest. |
| 31 | Rate limiting * | Cap the rate of requests per client or per resource to protect the system and enforce quotas. |

Sources: microservices.io and Azure (circuit breaker, retry, bulkhead, queue-based load leveling,
throttling, rate limiting); Hello Interview (backpressure in the Kafka deep dive).

### Storage engines

| # | Pattern | One line |
|---|---------|----------|
| 32 | LSM tree versus B-tree * | Compare the two write paths (log-structured merge with compaction against in-place page updates) and pick by read/write mix. |
| 33 | Write-ahead log | Persist each change to an append-only log before applying it, so a crash can be recovered. |

Sources: DDIA chapter 3 (SSTables and LSM-trees, B-trees, comparing the two); Fowler-DS
(write-ahead log, segmented log, high-water mark).

### Operations

| # | Pattern | One line |
|---|---------|----------|
| 34 | Multi-region and geo-distribution | Place data and compute in several regions so readers are close and a region loss is survivable. |
| 35 | Failover and disaster recovery | Define how a system hands off to a standby and how much data loss (RPO) and downtime (RTO) that costs. |
| 36 | Canary and blue-green deployment | Release to a small slice or a parallel stack first, so a bad build reaches few users and rolls back fast. |

Sources: Azure (deployment stamps, geode, health endpoint monitoring, strangler fig); DDIA chapter
1 (reliability, failover) and the Google SRE material for release safety.

Count: **36 patterns.**

---

## 4. The tag vocabulary

Tags drive the facet rail and the graph on `/design`. Three tag groups: domain, difficulty, kind.

### Domains

One domain per design, chosen to match the facet rail a reader browses by.

| Domain | What it covers |
|--------|----------------|
| Infrastructure and platform | Caches, queues, stores, id services, crawlers, and other plumbing. |
| Storage and files | Object stores, file sync, and blob-heavy systems. |
| Media and streaming | Video and audio upload, transcode, and delivery. |
| Social and feeds | Timelines, photos, activity feeds, matching, counters. |
| Messaging and realtime | Chat, notifications, live comments, presence. |
| Search and discovery | Autocomplete, search engines, indexing, aggregation. |
| Geo and location | Proximity, routing, ride-hailing, delivery. |
| Commerce and payments | Checkout, ticketing, auctions, ledgers, exchanges. |
| Scheduling and jobs | Job schedulers, batch runs, cron at scale. |
| Analytics and metrics | Monitoring, aggregation, top-K, warehouses. |
| Productivity and collaboration | Documents, whiteboards, judges. |
| AI and machine learning | Chatbots, recommendation, ranking. |
| Gaming | Matchmaking, leaderboards, authoritative game servers. |
| Identity and security | Auth, access, secrets, abuse defence. |

That is 14 domains. Identity and security has no product in section 1 yet; it is here because the
component layer (secret manager, IAM) and the patterns (rate limiting, load shedding) live in it,
and a design like "design an SSO or an API key service" belongs there when it is written.

### Difficulty (depth, not interview level)

Difficulty here measures how much of the distributed-systems toolkit a design forces you to use.
It is not the seniority of the person being asked, and it is not how long the answer is. It is the
depth a reader needs to hold the whole thing in working memory.

- **Entry.** A small number of components, and one idea carries the design (a read-heavy cache, a
  uniqueness constraint, a redirect). Few coupled constraints, one or two deep dives, failure
  modes you can list on one hand. The reader who was never handed the mental model can follow it
  end to end. Examples: URL shortener, rate limiter.
- **Mid.** Several interacting components and at least two constraints that pull against each
  other (ordering and exactly-once, fan-out and freshness, counting and hot keys). Needs a pattern
  or two and real tradeoff reasoning. Several deep dives, and the failure modes need a diagram.
  Examples: notification system, news feed, metrics monitoring.
- **Senior.** The design turns on a genuinely hard distributed problem: consensus, global
  ordering, multi-region consistency, exactly-once money movement, or contention at scale. The
  reader must reason about partial failure and correctness, not just scale. The answer has a
  hardest part that a wrong choice makes unsolvable. Examples: payment system, chat service,
  ticketmaster, collaborative editing.

### Kind values

Every entry in the catalog is exactly one of three kinds. The kind picks the template, the
drill-down behaviour, and the graph edges.

- **product**: a whole system you could be asked to design. Lives in section 1. Drills into
  components and cites patterns.
- **component**: one building block a product page hand-waves. Lives in section 2. Drills into the
  real services and is reachable from every product that uses it (the "used by" backlinks).
- **pattern**: a cross-cutting idea, not a node. Lives in section 3. Cited by products and
  components; has no map of its own, only the tradeoff table.

---

## 5. Delta against the current state

What exists today: the twelve entries in `packages/curriculum/src/designs.ts`, plus the three
lists in PLAN 7.16 (products, components, patterns). The verdict column says what to do.

### The twelve entries in `designs.ts`

| Current entry | Kind it should be | Taxonomy section | Verdict |
|---------------|-------------------|------------------|---------|
| `rate-limiter` | product | 1 (#5) | Keep. Add domain, difficulty. |
| `news-feed` | product | 1 (#11) | Keep. Add tags. |
| `chat` | product | 1 (#10) | Keep. Rename title to "Chat service". |
| `metrics-pipeline` | product | 1 (#36) | Rename to "Metrics monitoring" to match the field's name. |
| `payment-system` | product | 1 (#29) | Keep. Add tags. |
| `search` | product | 1 (#16) | Rename to "Web search engine" to separate it from the search-index component. |
| `consistent-hashing` | pattern | 3 (#3) | Reclassify: it is a pattern, not a product. |
| `unique-id-generator` | product (component-shaped) | 1 (#3), 2 (#21) | Keep as a design, cross-link to the ID service component. |
| `web-crawler` | product | 1 (#6) | Keep. Add tags. |
| `notification-service` | product | 1 (#9) | Keep. Add tags. |
| `autocomplete` | product | 1 (#15) | Keep. Rename to "Search autocomplete". |
| `replication-and-partitioning` | pattern (two) | 3 (#1, #2) | Reclassify: it is two patterns, not a product. Split. |

Net: 8 stay products, 2 reclassify to patterns, 1 reclassifies toward a component, 1 keeps its
shape, and 4 get a rename.

### PLAN 7.16 lists

| Plan list | In the plan | In this taxonomy | Verdict |
|-----------|-------------|------------------|---------|
| Products | bitly, news feed, chat, YouTube, Uber, payment, ticketmaster, top-k, job scheduler, proximity, maps, drive, object store, crawler, metrics, ad click, price tracker, docs, flash sale, "and the rest" | 48 in section 1 | Keep all 19 named. Add 29 more (id generator, distributed cache, message queue, notification, autocomplete, post search, news aggregator, live streaming, Instagram, Strava, counter, Tinder, auction, exchange, storefront, hotel booking, wallet, e-commerce, metrics covered, recommendation, chatbot, chess, leaderboard, multiplayer, judge, whiteboard, analytics warehouse, distributed counter). |
| Components | 23 named | 32 in section 2 | Keep all 23. Add graph database, message queue, distributed lock, rate limiter, observability stack, notification gateway, and fold service discovery into coordination. |
| Patterns | about 15 | 36 in section 3 | Keep all. Add 22 (quorums, leader election and failure detection, event sourcing, CQRS, outbox, DLQ, cache invalidation, cache stampede, hot keys, materialized views, fan-out on write vs read, circuit breaker, bulkhead, retry and backoff, timeouts, load shedding, WAL, multi-region, failover and DR, canary and blue-green). |

Nothing is cut. Everything named in the plan survives; the delta is additions, four renames, and
two reclassifications.

---

## 6. Counts and the gaps the sweep turned up

Final counts:

- **Product designs: 48** (section 1).
- **Component designs: 32** (section 2).
- **Patterns: 36** (section 3).
- **Domains: 14**, **difficulty values: 3**, **kind values: 3** (section 4).

The ten things the current plan was missing that matter most:

1. **Consensus as a first-class pattern.** Leader election, quorums, Paxos, leases, and the
   replicated log sit under every coordination service, and the plan did not name any of them.
2. **Event sourcing, CQRS, and the transactional outbox.** The three patterns that turn a
   database change into a reliable event, and the whole reason CDC exists.
3. **The resilience trio: circuit breaker, bulkhead, retry and backoff.** Named in the plan only
   as an afterthought, and they are the first thing a senior answer reaches for.
4. **Cache invalidation, cache stampede, and hot keys.** The plan named caching strategies but
   skipped the three problems that actually bite a cache.
5. **Multi-region, failover, and disaster recovery, with RPO and RTO.** Absent from the plan and
   unavoidable at the senior level.
6. **Canary and blue-green deployment, and load shedding.** The two operations patterns a
   production answer needs and the plan did not list.
7. **Coordination, service discovery, and the distributed lock as components.** The plan named a
   coordination service but not what it does or the lock that rides on it.
8. **The graph database.** A whole store class missing from the component list.
9. **The observability stack as a component.** Metrics, logs, and traces are a node on every real
   design, and the plan had none.
10. **The message queue as distinct from the log.** The plan wrote "Kafka-like log and queue" as
    one node; SQS-style queues and Kafka-style logs are different components with different
    guarantees.

Two smaller gaps worth recording: the **rate limiter** is both a product and a component and the
plan only had it as a product, and the **notification gateway** (APNs, FCM, Twilio) is the real
system behind the notification design, not a service the reader writes.

---

## 7. Sources

- Kleppmann, Martin. *Designing Data-Intensive Applications*. O'Reilly, 2018. (chapter and
  section structure: replication ch. 5, partitioning ch. 6, transactions ch. 7, consensus ch. 9,
  batch ch. 10, stream ch. 11)
- Xu, Alex. *System Design Interview: An Insider's Guide*. 2020. (chapters 1 to 16)
- McDowell, Gayle Laakmann. *Cracking the Coding Interview*. CareerCup, 2015. (DSA source, noted
  and set aside)
- Hello Interview. *System Design in a Hurry*. hellointerview.com/learn/system-design. (course
  navigation, Bitly breakdown, Kafka deep dive, Scaling Reads pattern)
- Fowler, Martin, and Unmesh Joshi. *Patterns of Distributed Systems*. 2023.
  martinfowler.com/articles/patterns-of-distributed-systems
- Fowler, Martin. *Patterns of Enterprise Application Architecture*. 2003.
  martinfowler.com/eaaCatalog
- Richardson, Chris. *A pattern language for microservices*. microservices.io/patterns
- Microsoft. *Cloud Design Patterns*. learn.microsoft.com/azure/architecture/patterns
- Amazon Web Services product catalogue, aws.amazon.com/products
- Google Cloud product catalogue, cloud.google.com/products
- Cloudflare product catalogue, cloudflare.com/products
