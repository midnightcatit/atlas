<script lang="ts">
	import { prefersReducedMotion } from '$lib/components/interactive/motion';

	/**
	 * What each delivery guarantee does when the acknowledgement is lost. The
	 * scenario is fixed and the same in all three: the message arrives, the consumer
	 * processes it, and the ack never reaches the producer, which is the fault that
	 * makes the choice matter. Pick a guarantee and watch the outcome.
	 */
	type Mode = 'at-most-once' | 'at-least-once' | 'exactly-once';

	const modes: { id: Mode; label: string; rule: string }[] = [
		{ id: 'at-most-once', label: 'At most once', rule: 'Send, do not wait for an ack. No retry.' },
		{ id: 'at-least-once', label: 'At least once', rule: 'Ack after processing. On a lost ack, retry.' },
		{ id: 'exactly-once', label: 'Exactly once', rule: 'Ack after processing, then dedupe on an idempotency key.' },
	];

	let mode = $state<Mode>('at-least-once');
	let sent = $state(false);
	let pulse = $state(false);

	const current = $derived(modes.find((m) => m.id === mode)!);

	const outcome = $derived.by(() => {
		if (mode === 'at-most-once')
			return { delivered: 1, effect: 1, verdict: 'Once, and blind to loss. Fine for a metric, wrong for a payment.' };
		if (mode === 'at-least-once')
			return { delivered: 2, effect: 2, verdict: 'Delivered twice, applied twice. The duplicate is now your bug.' };
		return { delivered: 2, effect: 1, verdict: 'Delivered twice, applied once. The dedupe key is the whole trick.' };
	});

	function send() {
		if (prefersReducedMotion()) {
			sent = true;
			return;
		}
		sent = false;
		pulse = true;
		setTimeout(() => {
			sent = true;
			pulse = false;
		}, 60);
	}
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>When the acknowledgement is lost</h3>
		<p class="lede">
			Same message, same fault, three promises. Pick a guarantee and send the message. The message
			reaches the consumer in every case; what differs is what the producer does next.
		</p>
	</div>

	<div class="modes" role="group" aria-label="Delivery guarantee">
		{#each modes as m (m.id)}
			<button type="button" class:on={m.id === mode} onclick={() => { mode = m.id; sent = false; }}>
				{m.label}
			</button>
		{/each}
	</div>
	<p class="rule">{current.rule}</p>

	<div class="pipeline" aria-hidden="true">
		<span class="node producer">producer</span>
		<span class="wire" class:lost-ack={sent && mode !== 'at-most-once'}>
			<span class="dot" class:pulse></span>
		</span>
		<span class="node broker">broker</span>
		<span class="wire"></span>
		<span class="node consumer" class:dedupe={mode === 'exactly-once'}>consumer</span>
	</div>

	<div class="row">
		<button class="send" type="button" onclick={send}>Send message</button>
	</div>

	{#if sent}
		<div class="readout">
			<div><span>deliveries at the consumer</span><b class="tabular">{outcome.delivered}</b></div>
			<div><span>times the effect applies</span><b class="tabular">{outcome.effect}</b></div>
			<p class="verdict">{outcome.verdict}</p>
		</div>
	{:else}
		<p class="hint">Press Send to run the scenario.</p>
	{/if}

	<figcaption>
		The ack and the delivery are two events over an unreliable link, and only the producer that keeps
		waiting can be sure the work happened. That is why at-least-once is the default and exactly-once
		is really at-least-once plus an idempotent consumer.
	</figcaption>
</figure>

<style>
	.interactive {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.8rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	.modes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.modes button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.9rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.modes button.on {
		border-color: var(--signal);
		color: var(--signal);
		background: var(--wash);
	}
	.rule {
		margin: 0.6rem 0 1rem;
		font-size: 0.82rem;
		color: var(--steel);
	}
	.pipeline {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		flex-wrap: wrap;
	}
	.node {
		font-family: var(--font-data);
		font-size: 0.72rem;
		padding: 0.35rem 0.6rem;
		border-radius: 6px;
		border: 1px solid var(--chart-2);
		background: color-mix(in oklab, var(--chart-2) 16%, var(--die));
		color: var(--ink);
	}
	.node.broker {
		border-color: var(--copper);
		background: color-mix(in oklab, var(--copper) 16%, var(--die));
	}
	.node.consumer {
		border-color: var(--signal);
		background: color-mix(in oklab, var(--signal) 16%, var(--die));
	}
	.node.dedupe {
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--signal) 30%, transparent);
	}
	.wire {
		position: relative;
		flex: 1;
		min-width: 2rem;
		height: 2px;
		background: var(--hairline-strong);
	}
	.wire.lost-ack::after {
		content: 'ack lost';
		position: absolute;
		top: -1.05rem;
		left: 50%;
		transform: translateX(-50%);
		font-size: 0.62rem;
		color: var(--copper);
		white-space: nowrap;
	}
	.dot {
		position: absolute;
		top: 50%;
		left: 0;
		width: 8px;
		height: 8px;
		margin-top: -4px;
		border-radius: 50%;
		background: var(--signal);
	}
	.dot.pulse {
		animation: slide 0.6s ease-in-out;
	}
	@keyframes slide {
		from { left: 0; }
		to { left: calc(100% - 8px); }
	}
	@media (prefers-reduced-motion: reduce) {
		.dot.pulse { animation: none; }
	}
	.row {
		margin-top: 1rem;
	}
	.send {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.35rem 1rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.send:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.readout {
		margin-top: 1rem;
		display: grid;
		gap: 0.4rem;
	}
	.readout > div {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		max-width: 24rem;
		font-size: 0.85rem;
		border-bottom: 1px solid var(--hairline);
		padding-bottom: 0.3rem;
	}
	.readout b {
		color: var(--ink);
	}
	.verdict {
		margin: 0.3rem 0 0;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.hint {
		margin: 0.8rem 0 0;
		font-size: 0.83rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
