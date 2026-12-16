<script lang="ts">
	/**
	 * The order lifecycle as a state machine you drive. Each move either lands in a
	 * legal state or is refused, which is the module's point made interactive: the
	 * guard on the transition is what keeps an illegal move out of the type.
	 *
	 * The states and the legal moves are the lab's. An order is new, then accepted,
	 * then partial, then filled or canceled, and no other move makes sense.
	 */
	type OrderState = 'new' | 'accepted' | 'partial' | 'filled' | 'canceled';

	const LEGAL: Record<OrderState, Record<string, OrderState>> = {
		new: { submit: 'accepted' },
		accepted: { partial_fill: 'partial', fill: 'filled', cancel: 'canceled' },
		partial: { fill: 'filled', cancel: 'canceled' },
		filled: {},
		canceled: {},
	};

	const STATES: { key: OrderState; label: string }[] = [
		{ key: 'new', label: 'new' },
		{ key: 'accepted', label: 'accepted' },
		{ key: 'partial', label: 'partial' },
		{ key: 'filled', label: 'filled' },
		{ key: 'canceled', label: 'canceled' },
	];

	const EVENTS = ['submit', 'partial_fill', 'fill', 'cancel'];

	const START = 'Start: a new order. Submit it to accept.';

	let current = $state<OrderState>('new');
	let note = $state(START);
	let history = $state<OrderState[]>([]);

	function fire(event: string) {
		const next = LEGAL[current][event];
		if (next) {
			history = [...history, current];
			current = next;
			note = `Moved to ${next}.`;
		} else {
			note = `Refused: illegal move ${event} from ${current}.`;
		}
	}

	function reset() {
		current = 'new';
		note = START;
		history = [];
	}
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Walk the order lifecycle</h3>
		<p class="lede">
			Fire an event and watch the order move, or get refused. The guard rejects any move the
			lifecycle does not allow, so an illegal state is never reached.
		</p>
	</div>

	<ul class="states">
		{#each STATES as s (s.key)}
			<li class:current={s.key === current}>{s.label}</li>
		{/each}
	</ul>

	<div class="events" role="group" aria-label="Events">
		{#each EVENTS as e (e)}
			<button type="button" onclick={() => fire(e)}>{e}</button>
		{/each}
		<button type="button" class="reset" onclick={reset}>Reset</button>
	</div>

	<p class="readout" aria-live="polite">
		<span class="cur tabular">{current}</span>
		<span class="note">{note}</span>
	</p>

	<p class="trace">
		History: <span class="tabular">{history.join(' -> ') || 'none'}</span>
	</p>

	<figcaption>
		From filled, cancel is refused, because a filled order never changes again. Writing the legal
		moves down is what makes the illegal ones unrepresentable.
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
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	.states {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin: 0 0 0.9rem;
		padding: 0;
	}
	.states li {
		font-family: var(--font-data);
		font-size: 0.76rem;
		color: var(--steel);
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.15rem 0.7rem;
	}
	.states li.current {
		color: var(--signal);
		border-color: var(--signal);
		background: var(--wash);
	}
	.events {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.events button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.events button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.readout {
		display: flex;
		align-items: baseline;
		gap: 0.7rem;
		flex-wrap: wrap;
		margin: 0.9rem 0 0;
	}
	.cur {
		font-family: var(--font-data);
		font-size: 1.05rem;
		color: var(--signal);
	}
	.note {
		font-size: 0.85rem;
		color: var(--ink);
	}
	.trace {
		margin: 0.5rem 0 0;
		font-size: 0.8rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
