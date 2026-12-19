/**
 * The try-it-yourself exercise for each product design, keyed by the design's
 * slug. A reader builds the shape before the design below hands them one, then
 * compares. Each entry is the goal in the design's own terms, the pieces the
 * reader may place, and a pure check that passes when the arrangement meets the
 * goal and otherwise names the gap.
 *
 * Most designs turn on one decision, not a whole shape: a shared counter store, a
 * queue that decouples two services, a cache the store sits behind. The check
 * tests that decision and nothing it does not need, because the canvas has only
 * eight component types and a design that is mostly detail would get an exercise
 * about its one structural choice. The exercises live here, beside the design
 * page that renders them, not in the curriculum data.
 */
import type { PaletteKind, Predicate } from './buildModel';
import { rateLimiterCheck } from './buildChecks';
import { makeCheck, type Requirement } from './designChecks';

/** One design's exercise: what to build, the pieces to build it from, and the check. */
export interface DesignExercise {
	/** What to build, in the design's own terms. */
	goal: string;
	/** The component types the reader may place. */
	palette: PaletteKind[];
	check: Predicate;
}

const has = (kind: PaletteKind, why: string): Requirement => ({ t: 'has', kind, why });
const count = (kind: PaletteKind, atLeast: number, why: string): Requirement => ({
	t: 'count',
	kind,
	atLeast,
	why,
});
const path = (kinds: PaletteKind[], why: string): Requirement => ({ t: 'path', kinds, why });
const edge = (from: PaletteKind, to: PaletteKind, why: string): Requirement => ({
	t: 'edge',
	from,
	to,
	why,
});
const noEdge = (from: PaletteKind, to: PaletteKind, why: string): Requirement => ({
	t: 'noEdge',
	from,
	to,
	why,
});

/** Build one exercise from its goal, palette, pass line, and requirements. */
function ex(
	goal: string,
	palette: PaletteKind[],
	pass: string,
	reqs: Requirement[],
): DesignExercise {
	return { goal, palette, check: makeCheck(pass, reqs) };
}

export const DESIGN_EXERCISES: Record<string, DesignExercise> = {
	'url-shortener': ex(
		'Serve the redirect from a cache in front of the store, so a hit never touches the store: the client calls the redirect service, the service reads the cache, and only a miss reaches the store. Label each hop with the interface it carries.',
		['client', 'service', 'cache', 'store'],
		'That is the redirect path: the lookup comes from the cache, and the store is reached only when the cache misses.',
		[
			has('client', 'Add a client. That is the browser following the short link.'),
			has(
				'service',
				'Add a service. That is the redirect endpoint that turns a code into a target.',
			),
			has(
				'cache',
				'Add a cache. Reads outweigh writes, so the lookup is served from a cache, not the store.',
			),
			has('store', 'Add a store. That is where the code to target mapping lives.'),
			path(
				['client', 'service', 'cache', 'store'],
				'Wire one read line: the client to the service, the service to the cache, and the cache to the store on a miss.',
			),
			noEdge(
				'service',
				'store',
				'The service still reaches the store directly, so a buried cache stops helping. Take that line out and let only a miss go to the store.',
			),
		],
	),
	'key-value-store': ex(
		'Spread the keys over more than one node behind one service, so the map grows by adding a node instead of reshuffling every key: the client reaches the service, and the service owns shards in more than one store.',
		['client', 'service', 'store'],
		'That is a sharded map: the service fronts more than one store, so no single node holds every key.',
		[
			has('client', 'Add a client. That is the caller reading and writing keys.'),
			has('service', 'Add a service. That is the node that routes a key to its shard.'),
			count(
				'store',
				2,
				'Put the keys on more than one node. Add a second store, so the keys are spread across shards rather than held on one.',
			),
			path(
				['client', 'service', 'store'],
				'Wire the read: the client reaches the service, and the service reaches a store.',
			),
		],
	),
	'unique-id-generator': ex(
		'Mint ids on the node, reading the state once rather than per id: the client calls the id service, the service reads its leased range from a store, and nothing on the id path calls another system.',
		['client', 'service', 'store', 'external'],
		'That is a local id mint: the lease is read from the store, and no per-id call leaves the service.',
		[
			has('client', 'Add a client. That is the caller minting an id.'),
			has('service', 'Add a service. That is the node that mints the id.'),
			has('store', 'Add a store. That is where the leased node range is kept.'),
			path(
				['client', 'service', 'store'],
				'Wire the path: the client reaches the service, and the service reads its lease from a store.',
			),
			noEdge(
				'service',
				'external',
				'Minting still calls another system on the id path. Take that line out; the node leases its range once, it does not ask per id.',
			),
		],
	),
	'distributed-cache': ex(
		'Put the cache in front of the store and keep the store off the read path: the client reads from the service, the service reads from the cache, and only a miss reaches the store.',
		['client', 'service', 'cache', 'store'],
		'That is the cache shape: every read goes through the cache, and the store is reached only on a miss.',
		[
			has('client', 'Add a client. That is the reader the cache speeds up.'),
			has('service', 'Add a service. That is the read path the cache sits in front of.'),
			has('cache', 'Add a cache between the service and the store.'),
			has('store', 'Add a store. That is the source of truth the cache fronts.'),
			path(
				['client', 'service', 'cache', 'store'],
				'Wire one read line: the client to the service, the service to the cache, and the cache to the store on a miss.',
			),
			noEdge(
				'service',
				'store',
				'The service still reaches the store directly, so the cache stops being the bet the read path makes. Take that line out.',
			),
		],
	),
	'rate-limiter': {
		goal: 'Wire the request path a limiter sits on: a client calls a gateway, the gateway checks a limiter, and the limiter counts against a counter store. Label each connection with the interface it carries.',
		palette: ['client', 'service', 'store'],
		check: rateLimiterCheck,
	},
	'web-crawler': ex(
		'Keep the frontier a queue, not a list in memory, and land the fetched pages in a store: a fetcher service appends a URL to the frontier queue, a worker service pulls it and fetches, and the page is written to a store.',
		['client', 'service', 'queue', 'store'],
		'That is the frontier: the queue decouples enqueue from fetch, and the bytes land in a store, not the queue.',
		[
			has('client', 'Add a client. That is the seed list the crawl starts from.'),
			has('queue', 'Add a queue. That is the frontier, which is larger than memory.'),
			has('store', 'Add a store. That is where the fetched pages go, not the frontier.'),
			path(
				['service', 'queue', 'service'],
				'Wire the crawl: a fetcher service appends to the frontier queue, and a worker service pulls from it.',
			),
		],
	),
	'distributed-message-queue': ex(
		'Put the log between the producer and the consumer, so the producer does not wait on the consumer and the consumer can replay: a producer service appends to a queue, and a consumer service reads from the same queue.',
		['service', 'queue'],
		'That is the log: the producer appends, the consumer reads, and the queue holds the records in between.',
		[
			has('queue', 'Add a queue. That is the log itself.'),
			path(
				['service', 'queue', 'service'],
				'Wire it through the queue: a producer service appends to it, and a consumer service reads from it.',
			),
			noEdge(
				'service',
				'service',
				'The producer still calls the consumer directly. Take that line out, so the record goes through the queue.',
			),
		],
	),
	'object-store': ex(
		'Keep the bytes and the key to chunk map in separate stores, so a large object never puts a database in the read path: the client calls the object service, and the service writes chunks to one store and the mapping to another.',
		['client', 'service', 'store'],
		'That is an object store: the bytes and the mapping live apart, and the read path is a key lookup, not a query.',
		[
			has('client', 'Add a client. That is the uploader and the reader.'),
			has('service', 'Add a service. That is the front door that stages and commits an object.'),
			count(
				'store',
				2,
				'Keep the bytes and the mapping apart. Add a second store, so the chunks and the key to chunk map are not one system.',
			),
			path(
				['client', 'service', 'store'],
				'Wire the path: the client reaches the service, and the service writes to a store.',
			),
		],
	),
	'notification-service': ex(
		'Fan the event out through a queue, then hand each channel to the provider behind one gateway: the core service appends the event to a queue, a sender service drains it, and the sender calls the external provider.',
		['service', 'queue', 'external'],
		'That is the fan-out: the core never calls a provider directly, the queue absorbs the burst, and the sender holds the provider call.',
		[
			has(
				'queue',
				'Add a queue. That is where the event waits, so the core is not held by a slow provider.',
			),
			path(
				['service', 'queue', 'service'],
				'Wire the fan-out: the core service appends to the queue, and a sender service drains it.',
			),
			edge(
				'service',
				'external',
				'The sender never reaches a provider. Draw the line from the sender service to the external provider, so the channel lives behind one gateway.',
			),
		],
	),
	chat: ex(
		'Write the message to a durable store, then fan it out through a queue so the sender does not wait on every recipient: the client sends to the chat service, the service appends to a store, and fans the message out through a queue to a delivery service.',
		['client', 'service', 'store', 'queue'],
		'That is the chat path: the message is durable before it fans out, and the queue keeps the sender off the slow recipients.',
		[
			has('client', 'Add a client. That is the device sending a message.'),
			has(
				'store',
				'Add a store. That is where the message is kept, so an offline client can replay it.',
			),
			has('queue', 'Add a queue. That is how the message fans out without the sender waiting.'),
			path(
				['client', 'service', 'store'],
				'Wire the write: the client reaches the chat service, and the service appends the message to a store.',
			),
			edge(
				'service',
				'queue',
				'The service never fans the message out. Draw the line from the chat service to the queue.',
			),
			edge(
				'queue',
				'service',
				'Nothing drains the queue. Draw the line from the queue to a delivery service.',
			),
		],
	),
	'news-feed': ex(
		'Build each follower timeline on the write, so a read never fans out: the client posts to the feed service, the service pushes the post through a queue into the timelines, and a reader pulls a ready timeline from a store.',
		['client', 'service', 'store', 'queue'],
		'That is fan-out on write: the post is pushed into the timelines through a queue, and the read is a single lookup.',
		[
			has('client', 'Add a client. That is the poster and the reader.'),
			has(
				'queue',
				'Add a queue. That is the fan-out, so the post goes to the followers without the poster waiting.',
			),
			edge(
				'service',
				'queue',
				'The feed service never pushes the post out. Draw the line from the service to the queue.',
			),
			has('store', 'Add a store. That is the precomputed timeline a read pulls from.'),
			path(
				['client', 'service', 'store'],
				'Wire the read: the client reaches the service, and the service serves the timeline from a store.',
			),
		],
	),
	'photo-feed': ex(
		'Serve the photos from the edge and build the derivatives off the write path: a reader asks the CDN, which reaches the object store only on a miss, and the upload service sends the original through a queue so the resizes happen behind the upload.',
		['client', 'service', 'store', 'cdn', 'queue'],
		'That is the split: bytes come from the CDN, the origin is the object store, and the resizes run off the upload path.',
		[
			has('cdn', 'Add a CDN. That is the edge a popular photo is served from.'),
			path(
				['client', 'cdn', 'store'],
				'Wire the read: the client asks the CDN, and the CDN reaches the object store only on a miss.',
			),
			has(
				'queue',
				'Add a queue. The resized derivatives are built off the upload path, not during it.',
			),
			edge(
				'service',
				'queue',
				'The upload service never hands off the original. Draw the line from the service to the queue.',
			),
		],
	),
	'activity-feed': ex(
		'Build both the social feed and the leaderboard from one stream, so neither scans the raw activities: an ingest service writes every activity to a queue, a processor reads it, and both views are served from a cache.',
		['service', 'queue', 'cache'],
		'That is the stream shape: one queue feeds the processor, and the feed and the leaderboard read from a cache, not the raw events.',
		[
			has('queue', 'Add a queue. That is the one stream both views are built from.'),
			path(
				['service', 'queue', 'service'],
				'Wire the stream: the ingest service appends every activity to the queue, and a processor reads it.',
			),
			has(
				'cache',
				'Add a cache. That is the materialized view the feed and the leaderboard are read from.',
			),
		],
	),
	'distributed-counter': ex(
		'Spread the increments over more than one shard and sum on read, so no single row takes every write: the client sends a like to the counter service, and the service spreads the increments across more than one store.',
		['client', 'service', 'store'],
		'That is a sharded counter: the writes land on more than one store, and the total is a sum across them.',
		[
			has('client', 'Add a client. That is the caller adding to the count.'),
			has('service', 'Add a service. That is the counter service.'),
			count(
				'store',
				2,
				'Spread the writes. Add a second store, so the increments are not all on one hot row.',
			),
			path(
				['client', 'service', 'store'],
				'Wire the write: the client reaches the service, and the service reaches a store.',
			),
		],
	),
	autocomplete: ex(
		'Answer the keystroke from memory and update the scores off the read path: the client calls the suggestion service, the service reads hot prefixes from a cache, and the query log feeds the ranking through a queue.',
		['client', 'service', 'cache', 'queue'],
		'That is the autocomplete shape: the read is a cache lookup, and the ranking is updated off the read path through a queue.',
		[
			has('client', 'Add a client. That is the keystroke arriving.'),
			has('service', 'Add a service. That is the suggestion endpoint.'),
			has(
				'cache',
				'Add a cache. The answer has to beat the next keystroke, so hot prefixes live in memory.',
			),
			path(
				['client', 'service', 'cache'],
				'Wire the read: the client reaches the service, and the service reads the prefix from the cache.',
			),
			has('queue', 'Add a queue. The scores are updated offline, off the read path.'),
			edge(
				'service',
				'queue',
				'The query log never reaches the ranking. Draw the line from the service to the queue that feeds it.',
			),
		],
	),
	search: ex(
		'Answer a query from an inverted index, not a scan, and index each change off a log: the client queries the search service, the service reads the index in a store, and the crawl feeds the index through a queue.',
		['client', 'service', 'store', 'queue'],
		'That is the search shape: a query is an index lookup, and the index is built off a log rather than written with the store.',
		[
			has('client', 'Add a client. That is the query.'),
			has('service', 'Add a service. That is the query node that merges the index shards.'),
			has('store', 'Add a store. That is the inverted index a query is answered from.'),
			path(
				['client', 'service', 'store'],
				'Wire the query: the client reaches the service, and the service reads the index in a store.',
			),
			edge(
				'service',
				'queue',
				'Nothing keeps the index fresh. Draw the line from the service to the queue the changes arrive on.',
			),
		],
	),
	'post-search': ex(
		'Keep the write store and the search index apart and sync them with events, so a crash between the two cannot leave them disagreeing: the post service writes to a store, and publishes the change to a queue that feeds the index.',
		['client', 'service', 'store', 'queue'],
		'That is CQRS in one direction: the store is the write model, the queue carries the change, and the index is the derived read model.',
		[
			has('client', 'Add a client. That is the poster and the searcher.'),
			has('service', 'Add a service. That is the write path for a post.'),
			has('store', 'Add a store. That is the post store, the write model.'),
			path(
				['client', 'service', 'store'],
				'Wire the write: the client reaches the service, and the service writes the post to a store.',
			),
			edge(
				'service',
				'queue',
				'The write never publishes a change. Draw the line from the service to the queue that feeds the index, instead of writing the index in the same request.',
			),
			has('queue', 'Add a queue. That is the event the index is built from.'),
		],
	),
	'news-aggregator': ex(
		'Pull from the sources and cluster the articles on a stream: a fetch service reads from the external sources, appends each article to a queue, and a processor clusters them into a store the reader queries.',
		['external', 'service', 'queue', 'store', 'client'],
		'That is the aggregator: the sources feed a stream, clustering runs as articles arrive, and the clustered stories land in a store.',
		[
			has('external', 'Add an external source. That is a publisher the aggregator pulls from.'),
			has('client', 'Add a client. That is the reader of the aggregated stories.'),
			path(
				['external', 'service', 'queue'],
				'Wire the pull: the fetch service reads from the sources, and appends each article to the queue so clustering runs on the stream.',
			),
			has('store', 'Add a store. That is where the clustered stories the reader queries are kept.'),
		],
	),
	'video-streaming': ex(
		'Transcode off the upload path and deliver from the edge: an upload service sends the original through a queue so the renditions are built in the background, and a viewer fetches the segments from the CDN, which reaches the object store only on a miss.',
		['client', 'service', 'store', 'cdn', 'queue'],
		'That is the streaming shape: the transcode runs behind a queue, and the bytes are served from the edge.',
		[
			has('cdn', 'Add a CDN. Delivery is pure edge, so a popular video is a cache hit.'),
			path(
				['client', 'cdn', 'store'],
				'Wire the watch: the client asks the CDN, and the CDN reaches the object store only on a miss.',
			),
			has('queue', 'Add a queue. The transcodes are a batch fan-out, run behind the upload.'),
			edge(
				'service',
				'queue',
				'The upload never hands off the original. Draw the line from the upload service to the queue.',
			),
		],
	),
	'live-streaming': ex(
		'Fan the live stream out through the edge, so one ingest reaches many viewers and the origin is not hit per viewer: the ingest service publishes short segments to the CDN, and viewers pull from the CDN.',
		['client', 'service', 'cdn'],
		'That is the live path: the edge fans out the segments, and no viewer reaches the origin directly.',
		[
			has('service', 'Add a service. That is the ingest that repackages the live stream.'),
			has('cdn', 'Add a CDN. The edge fans the segments out to the viewers.'),
			path(
				['client', 'cdn', 'service'],
				'Wire the watch: the client pulls from the CDN, and the CDN reaches the ingest service for the recent segments.',
			),
			noEdge(
				'client',
				'service',
				'A viewer still reaches the origin directly. Take that line out and let the CDN sit in front of every viewer.',
			),
		],
	),
	'file-sync': ex(
		'Store each block once under its hash and commit against the current head, so two divergent edits are kept rather than one overwriting the other: a device calls the sync service, and the service commits the changed blocks to a store.',
		['client', 'service', 'store'],
		'That is the sync path: the blocks are stored once, and the commit goes through the service, which can spot a divergence against the head.',
		[
			has('client', 'Add a client. That is a device in the sync.'),
			has('service', 'Add a service. That is the sync backend that commits a change.'),
			has('store', 'Add a store. That is where the blocks and the version chain live.'),
			path(
				['client', 'service', 'store'],
				'Wire the sync: the device reaches the service, and the service commits to a store.',
			),
		],
	),
	'ride-hailing': ex(
		'Keep the driver positions in memory and the trip in a durable store, because a lost position is harmless and a lost trip is not: a rider calls the matching service, the service reads the live positions from a cache, and it writes the trip to a store.',
		['client', 'service', 'cache', 'store'],
		'That is the ride path: matching reads the live index from memory, and the trip is written through to a store.',
		[
			has('client', 'Add a client. That is the rider asking for a ride.'),
			has('service', 'Add a service. That is the matching service.'),
			has('cache', 'Add a cache. Driver positions change every few seconds and live in memory.'),
			path(
				['client', 'service', 'cache'],
				'Wire the match: the rider reaches the service, and the service reads the nearby drivers from the cache.',
			),
			has(
				'store',
				'Add a store. The trip is a durable record, so losing one mid-ride is unacceptable.',
			),
			edge(
				'service',
				'store',
				'The trip is never written down. Draw the line from the service to the store that holds it.',
			),
		],
	),
	'proximity-service': ex(
		'Index the places once and shard them by cell, so a radius query reads a bounded set of cells instead of scanning: the client asks the proximity service, and the service reads the index spread over more than one store.',
		['client', 'service', 'store'],
		'That is the proximity shape: the index is prebuilt and sharded by cell, so a nearby query reads a few shards, not every place.',
		[
			has('client', 'Add a client. That is the nearby query.'),
			has('service', 'Add a service. That is the query node that finds the cells in range.'),
			count(
				'store',
				2,
				'Shard the index by cell. Add a second store, so a query reads the shards in range instead of every place.',
			),
			path(
				['client', 'service', 'store'],
				'Wire the query: the client reaches the service, and the service reads a shard.',
			),
		],
	),
	'maps-routing': ex(
		'Preprocess the road graph into an overlay and partition it by region, so a route explores thousands of nodes instead of millions: the client asks the routing service, and the service reads the overlay spread over more than one store.',
		['client', 'service', 'store'],
		'That is the routing shape: the overlay shortens the search, and the partitions are read only where the route crosses.',
		[
			has('client', 'Add a client. That is the route request.'),
			has('service', 'Add a service. That is the router.'),
			count(
				'store',
				2,
				'Partition the graph by region. Add a second store, so a route reads only the regions it crosses.',
			),
			path(
				['client', 'service', 'store'],
				'Wire the route: the client reaches the service, and the service reads the overlay in a store.',
			),
		],
	),
	'local-delivery': ex(
		'Keep the courier positions in a live index and the order in a durable store, and offer the order rather than assign it: a client places an order, the dispatch service reads couriers from a cache, and it writes the order to a store.',
		['client', 'service', 'cache', 'store'],
		'That is dispatch: the courier positions are live and disposable, and the order is durable, so a courier who drops out strands nothing.',
		[
			has('client', 'Add a client. That is the order being placed.'),
			has('service', 'Add a service. That is dispatch.'),
			has(
				'cache',
				'Add a cache. Courier positions change every few seconds and losing one is harmless.',
			),
			path(
				['client', 'service', 'cache'],
				'Wire the match: the order reaches dispatch, and dispatch reads the nearby couriers from the cache.',
			),
			has(
				'store',
				'Add a store. The order is durable, so losing one mid-delivery is the failure that matters.',
			),
			edge(
				'service',
				'store',
				'The order is never written down. Draw the line from dispatch to the store that holds it.',
			),
		],
	),
	matching: ex(
		'Read the candidates from a cache and record the swipe in a store, with a match created in the same write: a client asks the matching service, the service reads the candidate set from a cache, and it writes the swipe to a store.',
		['client', 'service', 'cache', 'store'],
		'That is the matching shape: the candidate read is cheap, and the swipe write is where a match is decided.',
		[
			has('client', 'Add a client. That is the swipe.'),
			has('service', 'Add a service. That is the matching service.'),
			has(
				'cache',
				'Add a cache. The candidate set is a spatial query behind an exclusion set, so it is cached.',
			),
			path(
				['client', 'service', 'cache'],
				'Wire the read: the client reaches the service, and the service reads the candidates from the cache.',
			),
			has(
				'store',
				'Add a store. The swipe is written once per pair, and the match is decided in that write.',
			),
			edge(
				'service',
				'store',
				'The swipe is never recorded. Draw the line from the service to the store that holds it.',
			),
		],
	),
	ticketing: ex(
		'Serve availability from a cache and take the seat with a hold in a store, so a crowd of viewers never reaches the inventory directly: a buyer asks the ticketing service, the service reads availability from a cache, and a hold is taken in a store.',
		['client', 'service', 'cache', 'store'],
		'That is the on-sale: availability is cheap and possibly stale, and the hold is what reserves the seat.',
		[
			has('client', 'Add a client. That is the buyer.'),
			has('service', 'Add a service. That is the ticketing endpoint.'),
			has('cache', 'Add a cache. Availability is served from a cache and may be a second stale.'),
			path(
				['client', 'service', 'cache'],
				'Wire the browse: the buyer reaches the service, and the service reads availability from the cache.',
			),
			has('store', 'Add a store. The hold is what reserves the seat, so it is taken durably.'),
			edge(
				'service',
				'store',
				'The seat is never held. Draw the line from the service to the store where the hold is taken.',
			),
		],
	),
	'online-auction': ex(
		'Append every bid to one ordered log per auction, so the price is a fold over the log and the close shares the same sequence: a client sends a bid to the auction service, the service appends it to a queue, and the state is folded into a store.',
		['client', 'service', 'queue', 'store'],
		'That is the auction: one log gives every bid one order, and the close is just another entry on it.',
		[
			has('client', 'Add a client. That is a bidder.'),
			has('service', 'Add a service. That is the auction authority that accepts a bid.'),
			has('queue', 'Add a queue. One log per auction is what orders every bid.'),
			path(
				['client', 'service', 'queue'],
				'Wire the bid: the bidder reaches the service, and the service appends the bid to the log.',
			),
			has('store', 'Add a store. The folded state and the settled result live there.'),
		],
	),
	'payment-system': ex(
		'Write the ledger entry and the event in one local step, then call the bank as a saga: a client sends a payment to the payment service, the service writes the ledger to a store, appends an event to a queue, and calls the external bank.',
		['client', 'service', 'store', 'queue', 'external'],
		'That is the payment shape: the ledger write and the event go together, and the bank call is a separate step that can be retried.',
		[
			has('client', 'Add a client. That is the payer.'),
			has('service', 'Add a service. That is the payment service.'),
			has('store', 'Add a store. That is the ledger, which is the truth.'),
			path(
				['client', 'service', 'store'],
				'Wire the payment: the payer reaches the service, and the service writes the ledger entry to a store.',
			),
			has('queue', 'Add a queue. The event goes out with the ledger write, through the outbox.'),
			edge(
				'service',
				'queue',
				'The ledger change never publishes an event. Draw the line from the service to the queue, so the event is not lost if the process dies.',
			),
			has('external', 'Add the external bank. A payment that leaves the system has to call one.'),
			edge(
				'service',
				'external',
				'The bank is never called. Draw the line from the service to the external bank, as the saga step.',
			),
		],
	),
	'stock-exchange': ex(
		'Feed one deterministic engine from a sequenced log, so a restart is a replay and every participant sees one order: a client sends an order to the gateway service, the service sequences it onto a queue, and the engine folds the book into a store.',
		['client', 'service', 'queue', 'store'],
		'That is the exchange: one log gives one order, and the book is rebuilt by replaying it.',
		[
			has('client', 'Add a client. That is a participant sending an order.'),
			has('service', 'Add a service. That is the gateway that validates and sequences an order.'),
			has('queue', 'Add a queue. The log is the source of truth the engine replays.'),
			path(
				['client', 'service', 'queue'],
				'Wire the order: the participant reaches the gateway, and the gateway sequences it onto the log.',
			),
			has('store', 'Add a store. The current book, rebuilt from the log, lives there.'),
		],
	),
	'flash-sale': ex(
		'Take the stock with one atomic check and decrement in memory, so a crowd far larger than the stock never reaches the inventory: a buyer asks the sale service, the service decrements the count in a cache, and only a winner is written to a store.',
		['client', 'service', 'cache', 'store'],
		'That is the flash sale: the count is held in memory, and the store sees only the winners.',
		[
			has('client', 'Add a client. That is the crowd at the on-sale.'),
			has('service', 'Add a service. That is the sale endpoint.'),
			has('cache', 'Add a cache. The count is decremented in memory in one atomic step.'),
			path(
				['client', 'service', 'cache'],
				'Wire the buy: the buyer reaches the service, and the service decrements the count in the cache.',
			),
			has(
				'store',
				'Add a store. Only a winner is written through, so the store sees the winners, not the crowd.',
			),
			edge(
				'service',
				'store',
				'No order is ever written down. Draw the line from the service to the store for the winners.',
			),
		],
	),
	storefront: ex(
		'Serve the catalog from a cache and keep the contended stock in a store, so a browse never hits the inventory: a shopper asks the storefront service, the service reads the catalog from a cache, and a checkout writes stock to a store.',
		['client', 'service', 'cache', 'store'],
		'That is the storefront: browse is cached, and the checkout is the only path to the stock.',
		[
			has('client', 'Add a client. That is the shopper.'),
			has('service', 'Add a service. That is the storefront.'),
			has(
				'cache',
				'Add a cache. The catalog is served from a cache, so a product page never hits the database.',
			),
			path(
				['client', 'service', 'cache'],
				'Wire the browse: the shopper reaches the service, and the service reads the catalog from the cache.',
			),
			has(
				'store',
				'Add a store. Inventory is the contended resource, and the checkout decrements it atomically.',
			),
			edge(
				'service',
				'store',
				'The checkout never reaches the stock. Draw the line from the service to the store for the checkout.',
			),
		],
	),
	'hotel-booking': ex(
		'Serve availability from a cache and take the reservation in a store across the whole stay, so overlapping nights cannot both be sold: a guest asks the booking service, the service reads availability from a cache, and a reservation is taken in a store.',
		['client', 'service', 'cache', 'store'],
		'That is the booking: availability is a cheap read, and the reservation holds the whole range at once.',
		[
			has('client', 'Add a client. That is the guest.'),
			has('service', 'Add a service. That is the booking service.'),
			has(
				'cache',
				'Add a cache. Availability is a range read, served from a cache that can be a second stale.',
			),
			path(
				['client', 'service', 'cache'],
				'Wire the search: the guest reaches the service, and the service reads availability from the cache.',
			),
			has(
				'store',
				'Add a store. The reservation locks the room type across the whole range, so it is taken durably.',
			),
			edge(
				'service',
				'store',
				'The reservation is never held. Draw the line from the service to the store where it is taken.',
			),
		],
	),
	'digital-wallet': ex(
		'Keep the ledger the truth and the balance a cached view, and move money to the bank as a saga: a client asks the wallet service, the service appends a balanced entry to a store and an event to a queue, and it calls the external bank.',
		['client', 'service', 'store', 'cache', 'queue', 'external'],
		'That is the wallet: every movement is a balanced pair, the balance is a view, and the bank call is a compensable step.',
		[
			has('client', 'Add a client. That is the wallet owner.'),
			has('service', 'Add a service. That is the wallet service.'),
			has('store', 'Add a store. That is the ledger, which is the truth.'),
			path(
				['client', 'service', 'store'],
				'Wire the movement: the owner reaches the service, and the service appends the entry to the ledger.',
			),
			has('cache', 'Add a cache. The balance is a derived view, kept for fast reads.'),
			has(
				'queue',
				'Add a queue. The movement publishes an event for the bank saga and the reconciliation.',
			),
			edge(
				'service',
				'queue',
				'The movement never publishes an event. Draw the line from the service to the queue.',
			),
			has('external', 'Add the external bank. A top-up or withdrawal leaves the wallet.'),
			edge(
				'service',
				'external',
				'The bank is never called. Draw the line from the service to the external bank, as the saga step.',
			),
		],
	),
	'price-tracking': ex(
		'Fetch each tracked page under the source rate limit and append every sample to a store: a fetch service reads from the external sources and appends each price to a queue that lands in a store.',
		['external', 'service', 'queue', 'store'],
		'That is the tracker: the fetches are paced per source, and the history is append-only.',
		[
			has('external', 'Add an external source. That is a retailer page the tracker fetches.'),
			has('service', 'Add a service. That is the fetcher, which is the cost.'),
			path(
				['external', 'service', 'queue'],
				'Wire the fetch: the service reads from the sources, and appends each sample to the queue so the writes are paced.',
			),
			has('store', 'Add a store. The price history is append-only, one row per sample.'),
		],
	),
	'metrics-pipeline': ex(
		'Append every sample to a time-series store through a stream, so a write never updates a row: an agent sends a sample to the ingest service, the service appends it to a queue, and the sample lands in a store.',
		['client', 'service', 'queue', 'store'],
		'That is the metrics pipeline: samples are append-only, and the stream absorbs the write rate.',
		[
			has('client', 'Add a client. That is the agent reporting a sample.'),
			has('service', 'Add a service. That is the ingest endpoint.'),
			path(
				['client', 'service', 'queue'],
				'Wire the sample: the agent reaches the service, and the service appends it to the queue.',
			),
			has(
				'store',
				'Add a store. That is the time-series database the samples land in, never updated in place.',
			),
		],
	),
	'ad-click-aggregator': ex(
		'Treat the raw click stream as the truth and the counts as a derived view, so a logic change is a replay: a click reaches the ingest service, the service appends it to a queue, and the counts are folded into a store.',
		['client', 'service', 'queue', 'store'],
		'That is the aggregator: the stream is the truth, and the counts can be rebuilt by replaying it.',
		[
			has('client', 'Add a client. That is the click arriving.'),
			has('service', 'Add a service. That is the ingest endpoint.'),
			path(
				['client', 'service', 'queue'],
				'Wire the click: the click reaches the service, and the service appends it to the raw stream.',
			),
			has('store', 'Add a store. That is the derived count table, which the stream can rebuild.'),
		],
	),
	'top-k': ex(
		'Keep the counts in a bounded-memory sketch fed by the stream, so memory stays fixed no matter how many distinct items appear: an event reaches the ingest service, the service appends it to a queue, and the sketch is held in a store.',
		['client', 'service', 'queue', 'store'],
		'That is the top-K shape: the stream feeds one sketch, and the count never grows with the number of distinct items.',
		[
			has('client', 'Add a client. That is an event in the stream.'),
			has('service', 'Add a service. That is the ingest endpoint.'),
			path(
				['client', 'service', 'queue'],
				'Wire the event: the event reaches the service, and the service appends it to the stream.',
			),
			has(
				'store',
				'Add a store. That is where the bounded-memory sketch is held, not a counter per item.',
			),
		],
	),
	'analytics-pipeline': ex(
		'Land the raw events and build the warehouse by replaying them, so a bad model change is a rebuild, not a loss: a client writes through a service, the service appends events to a queue, and the warehouse is a store built from the landed files.',
		['client', 'service', 'store', 'queue'],
		'That is the pipeline: raw events land first, and the warehouse is a derived, replayable view.',
		[
			has('client', 'Add a client. That is the app emitting an event.'),
			has('service', 'Add a service. That is the ingest and landing path.'),
			has('store', 'Add a store. That is the warehouse, built from the landed events.'),
			path(
				['client', 'service', 'store'],
				'Wire the write: the app reaches the service, and the service lands the event for the warehouse.',
			),
			edge(
				'service',
				'queue',
				'Nothing carries the raw event to the warehouse build. Draw the line from the service to the queue the build reads.',
			),
			has(
				'queue',
				'Add a queue. That is the landed stream the warehouse is built from and rebuilt from.',
			),
		],
	),
	'job-scheduler': ex(
		'Own each firing with a single lease and dispatch it through a queue, so a common time does not stampede: a client registers a job with the scheduler service, the service writes the run to a store, and fires it onto a queue.',
		['client', 'service', 'queue', 'store'],
		'That is the scheduler: the timer is sharded, each run is a durable record, and the dispatch goes through a queue.',
		[
			has('client', 'Add a client. That is the job being registered.'),
			has('service', 'Add a service. That is the scheduler that owns the firing.'),
			has('store', 'Add a store. A run is a durable record, so a worker that dies is retried.'),
			path(
				['client', 'service', 'store'],
				'Wire the job: the client reaches the scheduler, and the scheduler writes the run to a store.',
			),
			has(
				'queue',
				'Add a queue. The dispatch goes through a queue, which absorbs a common-time burst.',
			),
			edge(
				'service',
				'queue',
				'The run is never dispatched. Draw the line from the scheduler to the queue.',
			),
		],
	),
	'collaborative-editing': ex(
		'Make the operations the truth and the text a derived view, and order them through a stream: a client sends an edit to the document service, the service appends it to a queue, and the document is stored in a store.',
		['client', 'service', 'queue', 'store'],
		'That is the editing shape: edits are ordered, the text is derived from them, and a reconnect is a replay.',
		[
			has('client', 'Add a client. That is an editor.'),
			has('service', 'Add a service. That is the document service that orders the edits.'),
			has('queue', 'Add a queue. The operations are the truth, and they are appended in order.'),
			path(
				['client', 'service', 'queue'],
				'Wire the edit: the editor reaches the service, and the service appends the operation to the stream.',
			),
			has('store', 'Add a store. The document is derived from the operations and kept there.'),
		],
	),
	'collaborative-whiteboard': ex(
		'Order changes per object and keep a snapshot plus the changes since, so a late joiner converges: a client sends a change to the board service, the service orders it onto a queue, and the snapshot is held in a store.',
		['client', 'service', 'queue', 'store'],
		'That is the whiteboard: changes are per object, and a snapshot plus the tail brings a late joiner up to date.',
		[
			has('client', 'Add a client. That is a participant on the canvas.'),
			has('service', 'Add a service. That is the board service that orders the changes.'),
			has(
				'queue',
				'Add a queue. Changes are ordered per object, so everyone sees them in one order.',
			),
			path(
				['client', 'service', 'queue'],
				'Wire the change: the participant reaches the service, and the service orders it onto the stream.',
			),
			has('store', 'Add a store. The snapshot a late joiner is sent is kept there.'),
		],
	),
	'online-judge': ex(
		'Queue the submissions so a contest burst is absorbed by a bounded pool of runners, not the sandbox: a client submits to the judge service, the service appends the run to a queue, and the result is written to a store.',
		['client', 'service', 'queue', 'store'],
		'That is the judge: the queue absorbs the spike, and the runners are a bounded, isolated pool.',
		[
			has('client', 'Add a client. That is a submission.'),
			has('service', 'Add a service. That is the judge that accepts a submission.'),
			has('queue', 'Add a queue. Runs are queued, because submissions burst during a contest.'),
			path(
				['client', 'service', 'queue'],
				'Wire the submission: the client reaches the judge, and the judge appends the run to the queue.',
			),
			has('store', 'Add a store. The result is written there once the runner finishes.'),
		],
	),
	'ai-chatbot': ex(
		'Stream the reply from the model and keep the conversation in a store, with the slow model call behind the service: a client sends a prompt to the chat service, the service calls the external model, and the conversation is stored.',
		['client', 'service', 'store', 'external'],
		'That is the chatbot: the model call is external and slow, and the conversation is kept so the context survives a reconnect.',
		[
			has('client', 'Add a client. That is the user prompting.'),
			has(
				'service',
				'Add a service. That is the chat endpoint, and the place the model call is hidden behind.',
			),
			has('external', 'Add the external model. The completion is not built here.'),
			path(
				['client', 'service', 'external'],
				'Wire the prompt: the client reaches the service, and the service calls the model.',
			),
			has(
				'store',
				'Add a store. The conversation is kept per user, so the context is bounded, not lost.',
			),
			edge(
				'service',
				'store',
				'The conversation is never saved. Draw the line from the service to the store that holds it.',
			),
		],
	),
	recommendation: ex(
		'Run a cheap candidate stage before an expensive ranker, so the response stays fast: a client asks the recommendation service, the service reads candidates from a cache, and it reads features from a store.',
		['client', 'service', 'cache', 'store'],
		'That is the funnel: candidates come cheap from a cache, and the ranker reads features from a store.',
		[
			has('client', 'Add a client. That is the page asking for recommendations.'),
			has('service', 'Add a service. That is the recommendation service.'),
			has('cache', 'Add a cache. The cheap candidate stage reduces millions to hundreds there.'),
			path(
				['client', 'service', 'cache'],
				'Wire the funnel: the client reaches the service, and the service reads the candidates from the cache.',
			),
			has('store', 'Add a store. The ranker reads point-in-time features from the feature store.'),
			edge(
				'service',
				'store',
				'The ranker never reads a feature. Draw the line from the service to the store that holds them.',
			),
		],
	),
	'online-chess': ex(
		'Make the server the authority and the move list the durable record, so a client cannot lie and a game can be replayed: a client sends a move to the game service, and the service appends it to a store.',
		['client', 'service', 'store'],
		'That is the game: the server validates each move, and the position is derived from the move list in the store.',
		[
			has('client', 'Add a client. That is a player sending a move.'),
			has('service', 'Add a service. That is the server, which is the authority on the position.'),
			has(
				'store',
				'Add a store. The move list is the durable record, and the position is derived from it.',
			),
			path(
				['client', 'service', 'store'],
				'Wire the move: the player reaches the server, and the server appends the move to the record.',
			),
		],
	),
	leaderboard: ex(
		'Keep the board ordered in memory so a rank is an index lookup, and merge the shards for the top: a client asks the leaderboard service, the service reads the sorted board from a cache, and scores are written through to a store.',
		['client', 'service', 'cache', 'store'],
		'That is the leaderboard: the board is ordered in memory, and the global rank is a merge across shards.',
		[
			has('client', 'Add a client. That is a player and a reader.'),
			has('service', 'Add a service. That is the leaderboard service.'),
			has(
				'cache',
				'Add a cache. A sorted set is what makes the top-N a range and a rank an index lookup.',
			),
			path(
				['client', 'service', 'cache'],
				'Wire the read: the client reaches the service, and the service reads the board from the cache.',
			),
			has('store', 'Add a store. Scores are written through, so a lost board can be rebuilt.'),
			edge(
				'service',
				'store',
				'A score is never written down. Draw the line from the service to the store.',
			),
		],
	),
	'multiplayer-game': ex(
		'Run one authoritative loop that applies inputs in tick order, so every client shares one truth: a client sends input to the game service, the service orders it onto a queue, and the state is kept in a store.',
		['client', 'service', 'queue', 'store'],
		'That is the game server: the loop is authoritative, the inputs are ordered, and a laggy client corrects against the state.',
		[
			has('client', 'Add a client. That is a player sending input.'),
			has('service', 'Add a service. That is the authoritative loop.'),
			has(
				'queue',
				'Add a queue. Inputs are applied in tick order, so the loop gets one ordered stream.',
			),
			path(
				['client', 'service', 'queue'],
				'Wire the input: the player reaches the loop, and the loop applies it in tick order from the queue.',
			),
			has(
				'store',
				'Add a store. The authoritative state is kept there, so a dropped connection can be corrected.',
			),
		],
	),
};

/** The exercise for a design, or undefined when it has none (a component or a pattern). */
export function exerciseFor(slug: string): DesignExercise | undefined {
	return DESIGN_EXERCISES[slug];
}
