import { describe, expect, it } from 'vitest';
import type { DesignGraph } from '@m2m/curriculum';
import { traceStops } from './trace';

// The rate-limiter map: a client, a gateway, a limiter, a counter store and an
// order service, with a store beside the counter and a request path that loops
// back through the gateway. It carries the partition bands the real data does.
const rateLimiter: DesignGraph = {
	nodes: [
		{ id: 'client', label: 'API client', role: 'client', partition: 0, note: 'Sends requests' },
		{ id: 'gateway', label: 'API gateway', role: 'service', partition: 1 },
		{ id: 'limiter', label: 'Rate limiter', role: 'service', partition: 2, note: 'Token bucket' },
		{
			id: 'store',
			label: 'Counter store',
			role: 'cache',
			partition: 3,
			note: 'One bucket per key',
		},
		{
			id: 'orders',
			label: 'Order service',
			role: 'service',
			partition: 3,
			note: 'Runs when allowed',
		},
		{
			id: 'model',
			label: 'rl:{scope}',
			role: 'store',
			annotation: true,
			beside: 'store',
		},
	],
	edges: [
		{ from: 'client', to: 'gateway', label: 'GET /v1/orders', kind: 'request' },
		{ from: 'gateway', to: 'limiter', label: 'check(key)', kind: 'request' },
		{ from: 'limiter', to: 'store', label: 'EVAL', kind: 'write' },
		{ from: 'store', to: 'limiter', label: 'allowed', kind: 'response' },
		{ from: 'limiter', to: 'gateway', label: 'allow or 429', kind: 'response' },
		{ from: 'gateway', to: 'orders', label: 'forward', kind: 'request' },
		{ from: 'orders', to: 'gateway', label: '200 OK', kind: 'response' },
		{ from: 'gateway', to: 'client', label: '200 or 429', kind: 'response' },
	],
};

describe('traceStops', () => {
	it('walks the bands in order and lights the edge the flow arrives on', () => {
		const stops = traceStops(rateLimiter);
		expect(stops.map((s) => s.nodeId)).toEqual(['client', 'gateway', 'limiter', 'store', 'orders']);
		expect(stops[0]!.edgeIds).toEqual([]);
		expect(stops[1]!.edgeIds).toEqual(['client->gateway:0']);
		expect(stops[2]!.edgeIds).toEqual(['gateway->limiter:1']);
		expect(stops[3]!.edgeIds).toEqual(['limiter->store:2']);
		// orders sits in the same band as store, but its arrival edge is later,
		// so the walk reaches it second.
		expect(stops[4]!.edgeIds).toEqual(['gateway->orders:5']);
	});

	it('leaves annotation nodes out of the walk', () => {
		const stops = traceStops(rateLimiter);
		expect(stops.some((s) => s.nodeId === 'model')).toBe(false);
	});

	it('places a node with no partition after the flow that leads to it', () => {
		const graph: DesignGraph = {
			nodes: [
				{ id: 'a', label: 'A', role: 'client', partition: 0 },
				{ id: 'b', label: 'B', role: 'service' },
				{ id: 'c', label: 'C', role: 'store', partition: 1 },
			],
			edges: [{ from: 'a', to: 'b', label: 'go', kind: 'request' }],
		};
		expect(traceStops(graph).map((s) => s.nodeId)).toEqual(['a', 'b', 'c']);
	});
});
