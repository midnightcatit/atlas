<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A TLS 1.3 handshake, as a flow diagram. The client opens with what it can do,
	 * the server answers with its choice and a key share, proves who it is with a
	 * certificate and a signature, and both sides derive the same session keys and
	 * confirm with a Finished message. After that the records are encrypted. This is
	 * one round trip, down from two in TLS 1.2.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'client', label: 'Client' },
			{ id: 'server', label: 'Server' },
			{ id: 'result', label: 'Result' },
		],
		nodes: [
			{ id: 'hello', label: 'ClientHello: versions, ciphers, key share', group: 'client', color: 'var(--chart-3)' },
			{ id: 'sh', label: 'ServerHello: chosen cipher, key share', group: 'server', color: 'var(--signal)' },
			{ id: 'cert', label: 'Certificate, CertificateVerify signature', group: 'server', color: 'var(--copper)' },
			{ id: 'sf', label: 'server Finished (MAC over transcript)', group: 'server', color: 'var(--chart-2)' },
			{ id: 'verify', label: 'verify cert, derive keys', group: 'client', color: 'var(--chart-1)' },
			{ id: 'cf', label: 'client Finished', group: 'client', color: 'var(--chart-1)' },
			{ id: 'keys', label: 'AEAD session keys, forward secret', group: 'result', color: 'var(--chart-5)' },
		],
		edges: [
			{ from: 'hello', to: 'sh' },
			{ from: 'sh', to: 'cert' },
			{ from: 'cert', to: 'sf' },
			{ from: 'sf', to: 'verify' },
			{ from: 'verify', to: 'cf' },
			{ from: 'cf', to: 'keys' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={360}
	caption="Both sides mix the keys they exchanged into a shared secret, so an eavesdropper who recorded the whole conversation still cannot derive it later, which is forward secrecy. The certificate is what turns a key into an identity: a party the client already trusts has signed that this public key belongs to this name. The Finished messages are a message authentication code over everything exchanged so far, so a tampered handshake fails before any data is sent."
/>
