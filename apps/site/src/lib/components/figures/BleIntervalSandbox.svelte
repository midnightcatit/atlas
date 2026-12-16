<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * The BLE connection interval as a sandbox: set the interval, the slave latency,
	 * and the payload, and watch the two numbers an application feels move. The packet
	 * time and the packets per event follow the lab model at a one megabit physical
	 * layer, and the latency for one exchange is the interval times the slave latency
	 * plus one. The interval is bounded to the range the standard allows, seven and a
	 * half milliseconds to four seconds in steps of one and a quarter.
	 */
	const PHY_MBPS = 1;
	const PACKET_OVERHEAD = 10;
	const EVENT_OVERHEAD_US = 150;

	const inputs = [
		{ id: 'interval', label: 'connection interval', min: 7.5, max: 4000, step: 1.25, value: 50, unit: 'ms' },
		{ id: 'slaveLatency', label: 'slave latency', min: 0, max: 20, step: 1, value: 0, unit: 'events' },
		{ id: 'payload', label: 'packet payload', min: 20, max: 251, step: 1, value: 20, unit: 'bytes' },
	];

	function packetsPerEvent(payload: number, intervalMs: number): number {
		const packetUs = ((payload + PACKET_OVERHEAD) * 8) / PHY_MBPS;
		const budget = intervalMs * 1000 - EVENT_OVERHEAD_US;
		const n = Math.floor(budget / (2 * packetUs));
		return n >= 1 ? n : 1;
	}

	function readout(values: Record<string, number>) {
		const interval = values.interval ?? 7.5;
		const slaveLatency = Math.round(values.slaveLatency ?? 0);
		const payload = Math.round(values.payload ?? 20);
		const packets = packetsPerEvent(payload, interval);
		const goodputKbps = (packets * payload * 8) / interval;
		const latencyMs = interval * (slaveLatency + 1);
		return [
			{ label: 'packets per event', value: `${packets}` },
			{ label: 'goodput', value: `${goodputKbps.toFixed(0)} kbit/s` },
			{ label: 'latency, one exchange', value: `${latencyMs.toFixed(2)} ms` },
		];
	}

	// Geometry for the event timeline the canvas draws.
	const W = 560;
	const H = 150;
	const PADX = 40;
	const events = 8;
	const gap = (W - 2 * PADX) / (events - 1);
	const ex = (i: number) => PADX + i * gap;
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Packets per event, and the wait between them</h3>
		<p class="lede">
			Set the connection interval, the slave latency, and the payload. A packet queued just after an
			event waits for the next one, and slave latency lets the peripheral skip events and sleep between
			them. A shorter interval answers sooner and wakes more often; the payload sets how much fits in
			each event.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const slaveLatency = Math.round(values.slaveLatency ?? 0)}
			{@const waited = Math.min(events - 1, slaveLatency + 1)}
			<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="BLE connection events at a fixed interval with the wait for one exchange marked">
				<line x1={PADX} y1="70" x2={W - PADX} y2="70" stroke="var(--hairline)" />
				{#each Array.from({ length: events }, (_, i) => i) as i (i)}
					<rect x={ex(i) - 7} y="50" width="14" height="20" rx="2" fill="var(--signal)" opacity={i === 0 || i === waited ? 1 : 0.4} />
					<text x={ex(i)} y="42" text-anchor="middle" class="cap">event</text>
				{/each}
				<line x1={ex(0)} y1="88" x2={ex(waited)} y2="88" stroke="var(--copper)" />
				<line x1={ex(0)} y1="83" x2={ex(0)} y2="93" stroke="var(--copper)" />
				<line x1={ex(waited)} y1="83" x2={ex(waited)} y2="93" stroke="var(--copper)" />
				<text x={(ex(0) + ex(waited)) / 2} y="106" text-anchor="middle" class="cap">
					wait = interval × {slaveLatency + 1}
				</text>
				<text x={PADX} y="134" class="cap">the peripheral may skip {slaveLatency} event{slaveLatency === 1 ? '' : 's'} and stay connected</text>
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		The interval and the slave latency are the two levers, and both are a straight trade against battery.
		Halving the interval doubles the wakeups so a queued packet waits half as long. Raising the slave
		latency lets the peripheral sleep through events, which saves power and adds the wait it skips. There
		is no free setting, which is why a sensor sits at a long interval and a mouse at a short one.
	</figcaption>
</figure>

<style>
	.schematic {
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
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.cap {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
