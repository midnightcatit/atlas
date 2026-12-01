<script lang="ts">
	/**
	 * The connection interval, drawn. The central and the peripheral wake on a fixed
	 * schedule, exchange a packet each way, and sleep until the next event. A slave
	 * latency lets the peripheral skip a number of events and still be counted
	 * present, which saves power at the cost of more delay. The wait for the next
	 * event is the latency the application sees.
	 */
	const W = 740;
	const PAD = 40;
	const events = 6;
	const gap = (W - 2 * PAD) / events;
	const skipFrom = 2;
	const skipTo = 4;
</script>

<figure class="ble">
	<div class="head">
		<p class="eyebrow">Timing</p>
		<h3>The interval is the latency</h3>
		<p class="lede">
			A connection event every interval: the central polls, the peripheral answers. Between events
			both radios sleep. A data packet sent just after an event waits a whole interval for the next
			one.
		</p>
	</div>

	<svg viewBox="0 0 {W} 170" role="img" aria-label="BLE connection events at a fixed interval, with a skipped event">
		{#each Array(events) as _, i (i)}
			{@const x = PAD + i * gap}
			<rect x={x} y="40" width={gap * 0.35} height="20" rx="2" fill="var(--signal)" opacity="0.85" />
			<rect x={x + gap * 0.4} y="40" width={gap * 0.3} height="20" rx="2" fill="var(--copper)" opacity="0.85" />
			<text x={x} y="34" class="cap">event</text>
		{/each}

		<line x1={PAD} y1="88" x2={W - PAD} y2="88" stroke="var(--hairline)" />
		<text x={PAD} y="108" class="cap">one interval</text>
		<line x1={PAD} y1="100" x2={PAD + gap} y2="100" stroke="var(--steel)" />
		<line x1={PAD} y1="95" x2={PAD} y2="105" stroke="var(--steel)" />
		<line x1={PAD + gap} y1="95" x2={PAD + gap} y2="105" stroke="var(--steel)" />

		<rect x={PAD + skipFrom * gap} y="122" width={(skipTo - skipFrom) * gap} height="18" rx="2"
			fill="var(--chart-7)" opacity="0.2" />
		<text x={PAD + skipFrom * gap + 4} y="135" class="cap">slave latency: these events may be skipped</text>
		<text x={PAD} y="160" class="cap">blue: central polls. copper: peripheral replies.</text>
	</svg>

	<figcaption>
		A shorter interval means more events and lower latency, at the cost of more radio wakeups and
		more power. A longer interval saves battery and adds delay. Most devices settle between seven
		and fifty milliseconds, which is why BLE is fine for a sensor and wrong for a tight loop.
	</figcaption>
</figure>

<style>
	.ble {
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
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	svg {
		width: 100%;
		height: auto;
		margin-top: 0.7rem;
	}
	.cap {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
