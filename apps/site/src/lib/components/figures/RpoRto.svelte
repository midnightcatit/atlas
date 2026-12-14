<script lang="ts">
	/**
	 * The two clocks, side by side. The recovery point is how much work you lose, and
	 * it is set by the cadence of your backups and replication. The recovery time is
	 * how long you are down, and it is the sum of the detect, failover, and redirect
	 * times. Drag either slider and watch the two numbers.
	 */
	let rpo = $state(60);
	let rto = $state(30);

	function fmt(m: number): string {
		if (m === 0) return '0';
		if (m < 60) return `${m} min`;
		const h = Math.floor(m / 60);
		const mm = m % 60;
		return mm ? `${h} h ${mm} min` : `${h} h`;
	}
	// Bars scaled against a reference so the two read on one axis.
	const ref = 1440;
	const rpoW = $derived(Math.max(2, (rpo / ref) * 600));
	const rtoW = $derived(Math.max(2, (rto / ref) * 600));
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>How much you lose, how long you are down</h3>
		<p class="lede">
			The recovery point is the age of the newest copy you can restore to. The recovery time is
			the gap between the failure and the service being back. Both are yours to choose, and both
			cost money to shrink.
		</p>
	</div>

	<div class="ctrl">
		<label for="rpo-slider">Newest recoverable copy (RPO)</label>
		<input id="rpo-slider" type="range" min="0" max="1440" step="5" bind:value={rpo} />
		<span class="val tabular">{fmt(rpo)}</span>
	</div>
	<div class="ctrl">
		<label for="rto-slider">Detect + fail over + redirect (RTO)</label>
		<input id="rto-slider" type="range" min="0" max="180" step="5" bind:value={rto} />
		<span class="val tabular">{fmt(rto)}</span>
	</div>

	<svg viewBox="0 0 620 130" role="img" aria-label="Two bars: a data-loss window and a downtime window, scaled to the same axis">
		<text class="bl" x="0" y="34">data lost</text>
		<rect class="track" x="90" y="20" width="600" height="20" rx="5" />
		<rect class="fill loss" x="90" y="20" width={rpoW} height="20" rx="5" />
		<text class="bl" x="0" y="94">downtime</text>
		<rect class="track" x="90" y="80" width="600" height="20" rx="5" />
		<rect class="fill down" x="90" y="80" width={rtoW} height="20" rx="5" />
	</svg>

	<div class="readout">
		<span>RPO <b class="tabular">{fmt(rpo)}</b> of work at risk</span>
		<span>RTO <b class="tabular">{fmt(rto)}</b> of service down</span>
	</div>

	<figcaption>
		The two are paid for differently. The RPO shrinks with more frequent backups or tighter
		replication, and a zero RPO means a synchronous copy on every write, which costs latency. The
		RTO shrinks with faster detection and a warm standby, and a zero RTO means active-active with no
		failover at all. A drill is the only way to learn the real RTO, since the number in the document
		usually leaves out the DNS caches and the missing config.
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
	.ctrl {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		margin: 0.5rem 0;
	}
	.ctrl label {
		font-size: 0.82rem;
		min-width: 16rem;
	}
	.ctrl input {
		flex: 1;
	}
	.val {
		min-width: 4.5rem;
		text-align: right;
		font-size: 0.82rem;
		color: var(--ink);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.7rem 0 0.3rem;
	}
	.bl {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	.track {
		fill: var(--sunken);
		stroke: var(--hairline);
	}
	.fill.loss {
		fill: color-mix(in oklab, var(--copper) 60%, var(--die));
	}
	.fill.down {
		fill: color-mix(in oklab, var(--chart-7) 55%, var(--die));
	}
	.readout {
		display: flex;
		gap: 1.4rem;
		flex-wrap: wrap;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.readout b {
		color: var(--ink);
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
