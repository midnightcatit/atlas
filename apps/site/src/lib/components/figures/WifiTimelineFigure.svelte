<script lang="ts">
	/**
	 * One successful transmission, as a timing diagram: the channel is idle, the
	 * sender waits the DCF interframe space, counts down a random backoff in slot
	 * times, transmits the frame, then waits the short interframe space for an
	 * acknowledgement. The gaps are not slack; they are the protocol, and they are
	 * most of the fixed cost of a small frame. The microsecond values are the
	 * 802.11g OFDM timings.
	 */
	const W = 740;
	const PAD = 30;
	const segments = [
		{ label: 'DIFS 34 us', us: 34, color: 'var(--chart-6)' },
		{ label: 'backoff 3 slots', us: 27, color: 'var(--clock)' },
		{ label: 'frame (say 200 us)', us: 200, color: 'var(--copper)' },
		{ label: 'SIFS 16 us', us: 16, color: 'var(--signal)' },
		{ label: 'ACK 34 us', us: 34, color: 'var(--chart-2)' },
	];
	const total = segments.reduce((s, x) => s + x.us, 0);
	let x = PAD;
	const boxes = segments.map((s) => {
		const w = (s.us / total) * (W - 2 * PAD);
		const box = { ...s, x, w };
		x += w;
		return box;
	});
</script>

<figure class="timing">
	<div class="head">
		<p class="eyebrow">Timing</p>
		<h3>The gaps are the protocol</h3>
		<p class="lede">
			One frame that gets through: wait, back off, send, then wait for the acknowledgement. The
			fixed gaps dominate a small frame.
		</p>
	</div>

	<svg viewBox="0 0 {W} 150" role="img" aria-label="Timeline of a WiFi transmission with interframe spaces">
		{#each boxes as b, i (b.label)}
			<rect x={b.x} y="40" width={b.w} height="34" rx="3" fill={b.color} opacity="0.85" />
			<text x={b.x + 4} y={i % 2 === 0 ? 36 : 20} class="cap">{b.label}</text>
		{/each}
		<line x1={PAD} y1="92" x2={W - PAD} y2="92" stroke="var(--hairline)" />
		<text x={PAD} y="112" class="cap">time &rarr;</text>
		<text x={PAD} y="132" class="cap">total wire time for this frame is about 311 us, most of it waiting</text>
	</svg>

	<figcaption>
		The interframe spaces exist so that a station that has just received a frame gets to reply before
		anyone else may start, which keeps the acknowledgement from colliding with a new transmission. On
		a busy channel the backoff grows, and the same small frame that cost 300 microseconds alone can
		take milliseconds behind a queue.
	</figcaption>
</figure>

<style>
	.timing {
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
