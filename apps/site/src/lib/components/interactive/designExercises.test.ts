import { describe, expect, it } from 'vitest';
import { designs } from '@m2m/curriculum';
import {
	addLink,
	addPiece,
	emptyState,
	setLinkLabel,
	type BuildState,
	type PaletteKind,
} from './buildModel';
import { DESIGN_EXERCISES, exerciseFor } from './designExercises';

/**
 * Build an arrangement from a compact spec. `pieces` is `id:kind` pairs and
 * `links` is `from>to:label`, so a whole canvas fits on one line. Pieces land in
 * reading order on the small grid the canvas draws.
 */
function build(pieces: string, links: string): BuildState {
	let state = emptyState();
	pieces
		.split(',')
		.map((t) => t.trim())
		.filter(Boolean)
		.forEach((entry, i) => {
			const [id, kind] = entry.split(':').map((t) => t.trim()) as [string, PaletteKind];
			state = addPiece(state, { id, kind, label: id, col: i % 4, row: Math.floor(i / 4) });
		});
	if (links) {
		links
			.split(',')
			.map((t) => t.trim())
			.filter(Boolean)
			.forEach((entry, i) => {
				const [pair, label] = entry.split(':');
				const [from, to] = pair!.split('>').map((t) => t.trim());
				const id = `l${i}`;
				state = setLinkLabel(addLink(state, from!, to!, id), id, label?.trim() || 'call');
			});
	}
	return state;
}

interface Case {
	slug: string;
	good: { pieces: string; links: string };
	/** A near miss: the arrangement is close but does not meet the goal. */
	bad: { pieces: string; links: string };
	/** A fragment of the gap the bad arrangement should be told about. */
	msg: RegExp;
}

const CASES: Case[] = [
	{
		slug: 'url-shortener',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:hit, sv>ca:read, ca>st:miss',
		},
		bad: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:hit, sv>ca:read, ca>st:miss, sv>st:read',
		},
		msg: /still reaches the store directly/,
	},
	{
		slug: 'key-value-store',
		good: { pieces: 'c:client, sv:service, s1:store, s2:store', links: 'c>sv:get, sv>s1:get' },
		bad: { pieces: 'c:client, sv:service, s1:store', links: 'c>sv:get, sv>s1:get' },
		msg: /add a second store/i,
	},
	{
		slug: 'unique-id-generator',
		good: {
			pieces: 'c:client, sv:service, st:store, ex:external',
			links: 'c>sv:id, sv>st:lease',
		},
		bad: {
			pieces: 'c:client, sv:service, st:store, ex:external',
			links: 'c>sv:id, sv>st:lease, sv>ex:mint',
		},
		msg: /still calls another system/,
	},
	{
		slug: 'distributed-cache',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:read, sv>ca:read, ca>st:miss',
		},
		bad: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:read, sv>ca:read, ca>st:miss, sv>st:read',
		},
		msg: /still reaches the store directly/,
	},
	{
		slug: 'rate-limiter',
		good: {
			pieces: 'c:client, gw:service, lim:service, cnt:store',
			links: 'c>gw:req, gw>lim:check, lim>cnt:incr',
		},
		bad: { pieces: 'c:client, gw:service, cnt:store', links: 'c>gw:req, gw>cnt:incr' },
		msg: /two services/i,
	},
	{
		slug: 'web-crawler',
		good: {
			pieces: 'c:client, f:service, q:queue, w:service, st:store',
			links: 'f>q:url, q>w:pull',
		},
		bad: { pieces: 'c:client, f:service, w:service, st:store', links: 'f>w:url' },
		msg: /Add a queue/,
	},
	{
		slug: 'distributed-message-queue',
		good: { pieces: 'p:service, q:queue, k:service', links: 'p>q:append, q>k:read' },
		bad: { pieces: 'p:service, q:queue, k:service', links: 'p>q:append, q>k:read, p>k:call' },
		msg: /still calls the consumer directly/,
	},
	{
		slug: 'object-store',
		good: { pieces: 'c:client, sv:service, s1:store, s2:store', links: 'c>sv:put, sv>s1:chunk' },
		bad: { pieces: 'c:client, sv:service, s1:store', links: 'c>sv:put, sv>s1:chunk' },
		msg: /add a second store/i,
	},
	{
		slug: 'notification-service',
		good: {
			pieces: 'core:service, q:queue, send:service, ex:external',
			links: 'core>q:event, q>send:drain, send>ex:push',
		},
		bad: {
			pieces: 'core:service, q:queue, send:service, ex:external',
			links: 'core>q:event, q>send:drain',
		},
		msg: /never reaches a provider/,
	},
	{
		slug: 'chat',
		good: {
			pieces: 'c:client, sv:service, st:store, q:queue, ds:service',
			links: 'c>sv:send, sv>st:append, sv>q:fan, q>ds:deliver',
		},
		bad: {
			pieces: 'c:client, sv:service, st:store, q:queue, ds:service',
			links: 'c>sv:send, sv>st:append, sv>q:fan',
		},
		msg: /Nothing drains the queue/,
	},
	{
		slug: 'news-feed',
		good: {
			pieces: 'c:client, sv:service, q:queue, st:store',
			links: 'c>sv:feed, sv>st:timeline, sv>q:fan',
		},
		bad: {
			pieces: 'c:client, sv:service, q:queue, st:store',
			links: 'c>sv:feed, sv>st:timeline',
		},
		msg: /never pushes the post out/,
	},
	{
		slug: 'photo-feed',
		good: {
			pieces: 'c:client, cdn:cdn, st:store, sv:service, q:queue',
			links: 'c>cdn:get, cdn>st:miss, sv>q:transcode',
		},
		bad: {
			pieces: 'c:client, cdn:cdn, st:store, sv:service, q:queue',
			links: 'c>cdn:get, cdn>st:miss',
		},
		msg: /never hands off the original/,
	},
	{
		slug: 'activity-feed',
		good: {
			pieces: 'ing:service, q:queue, proc:service, ca:cache',
			links: 'ing>q:write, q>proc:read',
		},
		bad: { pieces: 'ing:service, q:queue, proc:service', links: 'ing>q:write, q>proc:read' },
		msg: /Add a cache/,
	},
	{
		slug: 'distributed-counter',
		good: { pieces: 'c:client, sv:service, s1:store, s2:store', links: 'c>sv:like, sv>s1:inc' },
		bad: { pieces: 'c:client, sv:service, s1:store', links: 'c>sv:like, sv>s1:inc' },
		msg: /add a second store/i,
	},
	{
		slug: 'autocomplete',
		good: {
			pieces: 'c:client, sv:service, ca:cache, q:queue',
			links: 'c>sv:type, sv>ca:prefix, sv>q:log',
		},
		bad: { pieces: 'c:client, sv:service, ca:cache, q:queue', links: 'c>sv:type, sv>ca:prefix' },
		msg: /never reaches the ranking/,
	},
	{
		slug: 'search',
		good: {
			pieces: 'c:client, sv:service, st:store, q:queue',
			links: 'c>sv:query, sv>st:lookup, sv>q:index',
		},
		bad: { pieces: 'c:client, sv:service, st:store, q:queue', links: 'c>sv:query, sv>st:lookup' },
		msg: /Nothing keeps the index fresh/,
	},
	{
		slug: 'post-search',
		good: {
			pieces: 'c:client, sv:service, st:store, q:queue',
			links: 'c>sv:post, sv>st:write, sv>q:event',
		},
		bad: { pieces: 'c:client, sv:service, st:store, q:queue', links: 'c>sv:post, sv>st:write' },
		msg: /never publishes a change/,
	},
	{
		slug: 'news-aggregator',
		good: {
			pieces: 'ex:external, sv:service, q:queue, st:store, c:client',
			links: 'ex>sv:read, sv>q:article',
		},
		bad: {
			pieces: 'ex:external, sv:service, q:queue, c:client',
			links: 'ex>sv:read, sv>q:article',
		},
		msg: /Add a store/,
	},
	{
		slug: 'video-streaming',
		good: {
			pieces: 'c:client, cdn:cdn, st:store, sv:service, q:queue',
			links: 'c>cdn:watch, cdn>st:miss, sv>q:transcode',
		},
		bad: {
			pieces: 'c:client, cdn:cdn, st:store, sv:service, q:queue',
			links: 'c>cdn:watch, cdn>st:miss',
		},
		msg: /never hands off the original/,
	},
	{
		slug: 'live-streaming',
		good: { pieces: 'c:client, cdn:cdn, sv:service', links: 'c>cdn:pull, cdn>sv:seg' },
		bad: { pieces: 'c:client, cdn:cdn, sv:service', links: 'c>cdn:pull, cdn>sv:seg, c>sv:pull' },
		msg: /still reaches the origin directly/,
	},
	{
		slug: 'file-sync',
		good: { pieces: 'c:client, sv:service, st:store', links: 'c>sv:commit, sv>st:block' },
		bad: { pieces: 'c:client, sv:service', links: 'c>sv:commit' },
		msg: /Add a store/,
	},
	{
		slug: 'ride-hailing',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:ride, sv>ca:near, sv>st:trip',
		},
		bad: { pieces: 'c:client, sv:service, ca:cache, st:store', links: 'c>sv:ride, sv>ca:near' },
		msg: /never written down/,
	},
	{
		slug: 'proximity-service',
		good: { pieces: 'c:client, sv:service, s1:store, s2:store', links: 'c>sv:near, sv>s1:cells' },
		bad: { pieces: 'c:client, sv:service, s1:store', links: 'c>sv:near, sv>s1:cells' },
		msg: /add a second store/i,
	},
	{
		slug: 'maps-routing',
		good: {
			pieces: 'c:client, sv:service, s1:store, s2:store',
			links: 'c>sv:route, sv>s1:overlay',
		},
		bad: { pieces: 'c:client, sv:service, s1:store', links: 'c>sv:route, sv>s1:overlay' },
		msg: /add a second store/i,
	},
	{
		slug: 'local-delivery',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:order, sv>ca:near, sv>st:order',
		},
		bad: { pieces: 'c:client, sv:service, ca:cache, st:store', links: 'c>sv:order, sv>ca:near' },
		msg: /never written down/,
	},
	{
		slug: 'matching',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:swipe, sv>ca:cand, sv>st:record',
		},
		bad: { pieces: 'c:client, sv:service, ca:cache, st:store', links: 'c>sv:swipe, sv>ca:cand' },
		msg: /never recorded/,
	},
	{
		slug: 'ticketing',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:buy, sv>ca:avail, sv>st:hold',
		},
		bad: { pieces: 'c:client, sv:service, ca:cache, st:store', links: 'c>sv:buy, sv>ca:avail' },
		msg: /never held/,
	},
	{
		slug: 'online-auction',
		good: {
			pieces: 'c:client, sv:service, q:queue, st:store',
			links: 'c>sv:bid, sv>q:append',
		},
		bad: { pieces: 'c:client, sv:service, q:queue', links: 'c>sv:bid, sv>q:append' },
		msg: /folded state/,
	},
	{
		slug: 'payment-system',
		good: {
			pieces: 'c:client, sv:service, st:store, q:queue, ex:external',
			links: 'c>sv:pay, sv>st:ledger, sv>q:event, sv>ex:bank',
		},
		bad: {
			pieces: 'c:client, sv:service, st:store, q:queue, ex:external',
			links: 'c>sv:pay, sv>st:ledger, sv>q:event',
		},
		msg: /bank is never called/,
	},
	{
		slug: 'stock-exchange',
		good: { pieces: 'c:client, sv:service, q:queue, st:store', links: 'c>sv:order, sv>q:seq' },
		bad: { pieces: 'c:client, sv:service, q:queue', links: 'c>sv:order, sv>q:seq' },
		msg: /current book/,
	},
	{
		slug: 'flash-sale',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:buy, sv>ca:dec, sv>st:order',
		},
		bad: { pieces: 'c:client, sv:service, ca:cache, st:store', links: 'c>sv:buy, sv>ca:dec' },
		msg: /No order is ever written down/,
	},
	{
		slug: 'storefront',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:browse, sv>ca:catalog, sv>st:stock',
		},
		bad: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:browse, sv>ca:catalog',
		},
		msg: /checkout never reaches the stock/,
	},
	{
		slug: 'hotel-booking',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:search, sv>ca:avail, sv>st:reserve',
		},
		bad: { pieces: 'c:client, sv:service, ca:cache, st:store', links: 'c>sv:search, sv>ca:avail' },
		msg: /reservation is never held/,
	},
	{
		slug: 'digital-wallet',
		good: {
			pieces: 'c:client, sv:service, st:store, ca:cache, q:queue, ex:external',
			links: 'c>sv:move, sv>st:ledger, sv>q:event, sv>ex:bank',
		},
		bad: {
			pieces: 'c:client, sv:service, st:store, ca:cache, q:queue, ex:external',
			links: 'c>sv:move, sv>st:ledger, sv>q:event',
		},
		msg: /bank is never called/,
	},
	{
		slug: 'price-tracking',
		good: {
			pieces: 'ex:external, sv:service, q:queue, st:store',
			links: 'ex>sv:read, sv>q:sample',
		},
		bad: { pieces: 'ex:external, sv:service, q:queue', links: 'ex>sv:read, sv>q:sample' },
		msg: /append-only/,
	},
	{
		slug: 'metrics-pipeline',
		good: { pieces: 'c:client, sv:service, q:queue, st:store', links: 'c>sv:sample, sv>q:append' },
		bad: { pieces: 'c:client, sv:service, q:queue', links: 'c>sv:sample, sv>q:append' },
		msg: /time-series database/,
	},
	{
		slug: 'ad-click-aggregator',
		good: { pieces: 'c:client, sv:service, q:queue, st:store', links: 'c>sv:click, sv>q:append' },
		bad: { pieces: 'c:client, sv:service, q:queue', links: 'c>sv:click, sv>q:append' },
		msg: /derived count table/,
	},
	{
		slug: 'top-k',
		good: { pieces: 'c:client, sv:service, q:queue, st:store', links: 'c>sv:event, sv>q:append' },
		bad: { pieces: 'c:client, sv:service, q:queue', links: 'c>sv:event, sv>q:append' },
		msg: /bounded-memory sketch/,
	},
	{
		slug: 'analytics-pipeline',
		good: {
			pieces: 'c:client, sv:service, st:store, q:queue',
			links: 'c>sv:write, sv>st:land, sv>q:build',
		},
		bad: { pieces: 'c:client, sv:service, st:store, q:queue', links: 'c>sv:write, sv>st:land' },
		msg: /Nothing carries the raw event/,
	},
	{
		slug: 'job-scheduler',
		good: {
			pieces: 'c:client, sv:service, st:store, q:queue',
			links: 'c>sv:register, sv>st:run, sv>q:fire',
		},
		bad: { pieces: 'c:client, sv:service, st:store, q:queue', links: 'c>sv:register, sv>st:run' },
		msg: /run is never dispatched/,
	},
	{
		slug: 'collaborative-editing',
		good: { pieces: 'c:client, sv:service, q:queue, st:store', links: 'c>sv:edit, sv>q:op' },
		bad: { pieces: 'c:client, sv:service, q:queue', links: 'c>sv:edit, sv>q:op' },
		msg: /derived from the operations/,
	},
	{
		slug: 'collaborative-whiteboard',
		good: { pieces: 'c:client, sv:service, q:queue, st:store', links: 'c>sv:change, sv>q:order' },
		bad: { pieces: 'c:client, sv:service, q:queue', links: 'c>sv:change, sv>q:order' },
		msg: /snapshot/,
	},
	{
		slug: 'online-judge',
		good: { pieces: 'c:client, sv:service, q:queue, st:store', links: 'c>sv:submit, sv>q:run' },
		bad: { pieces: 'c:client, sv:service, q:queue', links: 'c>sv:submit, sv>q:run' },
		msg: /result is written there/,
	},
	{
		slug: 'ai-chatbot',
		good: {
			pieces: 'c:client, sv:service, ex:external, st:store',
			links: 'c>sv:prompt, sv>ex:model, sv>st:conv',
		},
		bad: {
			pieces: 'c:client, sv:service, ex:external, st:store',
			links: 'c>sv:prompt, sv>ex:model',
		},
		msg: /never saved/,
	},
	{
		slug: 'recommendation',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:rec, sv>ca:cand, sv>st:feature',
		},
		bad: { pieces: 'c:client, sv:service, ca:cache, st:store', links: 'c>sv:rec, sv>ca:cand' },
		msg: /ranker never reads a feature/,
	},
	{
		slug: 'online-chess',
		good: { pieces: 'c:client, sv:service, st:store', links: 'c>sv:move, sv>st:record' },
		bad: { pieces: 'c:client, sv:service', links: 'c>sv:move' },
		msg: /move list is the durable record/,
	},
	{
		slug: 'leaderboard',
		good: {
			pieces: 'c:client, sv:service, ca:cache, st:store',
			links: 'c>sv:rank, sv>ca:board, sv>st:score',
		},
		bad: { pieces: 'c:client, sv:service, ca:cache, st:store', links: 'c>sv:rank, sv>ca:board' },
		msg: /score is never written down/,
	},
	{
		slug: 'multiplayer-game',
		good: { pieces: 'c:client, sv:service, q:queue, st:store', links: 'c>sv:input, sv>q:tick' },
		bad: { pieces: 'c:client, sv:service, q:queue', links: 'c>sv:input, sv>q:tick' },
		msg: /authoritative state/,
	},
];

describe('design exercises', () => {
	const productSlugs = designs.filter((d) => d.kind === 'product').map((d) => d.slug);

	it('covers every product design and nothing else', () => {
		for (const slug of productSlugs) {
			expect(exerciseFor(slug), `missing exercise for ${slug}`).toBeTruthy();
		}
		for (const slug of Object.keys(DESIGN_EXERCISES)) {
			expect(productSlugs, `${slug} is not a product design`).toContain(slug);
		}
	});

	it('has a passing and a failing case for every exercise', () => {
		expect(CASES.map((c) => c.slug).sort()).toEqual([...productSlugs].sort());
	});

	for (const c of CASES) {
		it(`${c.slug}: passes the good arrangement and names the gap in the bad one`, () => {
			const exercise = exerciseFor(c.slug);
			if (!exercise) throw new Error(`no exercise for ${c.slug}`);

			const good = exercise.check(build(c.good.pieces, c.good.links));
			expect(good.pass, `expected a pass, got: ${good.message}`).toBe(true);

			const bad = exercise.check(build(c.bad.pieces, c.bad.links));
			expect(bad.pass, 'expected a fail').toBe(false);
			expect(bad.message).toMatch(c.msg);
		});
	}
});
