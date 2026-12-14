<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A Diffie-Hellman key exchange, as a flow diagram. Each side picks a private
	 * number and publishes g raised to it. Raising the other side's public value to
	 * your own private value gives the same shared secret on both sides, and a
	 * watcher who sees both public values cannot compute it. This is how two parties
	 * agree on a key over a channel anyone can read.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'alice', label: 'Alice' },
			{ id: 'bob', label: 'Bob' },
			{ id: 'shared', label: 'Shared' },
		],
		nodes: [
			{ id: 'apriv', label: 'private a (secret)', group: 'alice', color: 'var(--chart-1)' },
			{ id: 'apub', label: 'public A = g^a', group: 'alice', color: 'var(--chart-3)' },
			{ id: 'bpriv', label: 'private b (secret)', group: 'bob', color: 'var(--chart-2)' },
			{ id: 'bpub', label: 'public B = g^b', group: 'bob', color: 'var(--chart-4)' },
			{ id: 'secret', label: 'B^a = A^b, the session key', group: 'shared', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'apriv', to: 'apub', label: 'g^a mod p' },
			{ from: 'bpriv', to: 'bpub', label: 'g^b mod p' },
			{ from: 'apub', to: 'secret', label: 'raised to b' },
			{ from: 'bpub', to: 'secret', label: 'raised to a' },
			{ from: 'apub', to: 'bpriv', label: 'A travels in the clear' },
			{ from: 'bpub', to: 'apriv', label: 'B travels in the clear' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={460}
	caption="The security rests on a one-way function: computing g^a from a is easy, and recovering a from g^a is hard. A watcher sees A and B but not either private exponent, so cannot reach the shared value. An attacker who records the traffic and steals a long-term key later still cannot derive past session keys, which is why ephemeral Diffie-Hellman, a fresh exponent per session, is what gives forward secrecy."
/>
