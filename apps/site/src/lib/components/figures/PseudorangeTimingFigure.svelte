<script lang="ts">
	/**
	 * How a pseudorange is measured. The satellite sends a known code; the receiver
	 * holds a copy and slides it until the two line up. The slide at which they lock is
	 * the travel time, and light travels about 0.3 metres in a nanosecond, so a
	 * nanosecond of timing error is 30 centimetres of position error. The code repeats
	 * every millisecond, which is why the integer part of the delay is ambiguous and
	 * the measurement is only a pseudorange.
	 */
	const W = 740;
	const PAD = 30;
	const bits = [1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0];
	const B = (W - 2 * PAD) / bits.length;
	const shift = B * 3.4;

	function pathFor(row: number, offset: number, color: string) {
		let d = '';
		bits.forEach((b, i) => {
			const x0 = PAD + i * B + offset;
			const y = b ? row - 12 : row + 12;
			d += `${i === 0 ? 'M' : 'L'}${x0} ${y} L${x0 + B} ${y} `;
		});
		return { d, color };
	}
	const sat = pathFor(60, 0, 'var(--signal)');
	const rx = pathFor(130, shift, 'var(--copper)');
</script>

<figure class="pr">
	<div class="head">
		<p class="eyebrow">Measurement</p>
		<h3>Sliding the code until it locks</h3>
		<p class="lede">
			The satellite's code and the receiver's copy, offset by the travel time. The shift that lines
			them up is the measurement, and it is the whole basis of the fix.
		</p>
	</div>

	<svg viewBox="0 0 {W} 210" role="img" aria-label="Satellite code and received code offset by travel time">
		<text x={PAD} y="30" class="cap">satellite code</text>
		<path d={sat.d} fill="none" stroke={sat.color} stroke-width="1.6" />
		<text x={PAD} y="168" class="cap">received code</text>
		<path d={rx.d} fill="none" stroke={rx.color} stroke-width="1.6" />

		<line x1={PAD} y1="34" x2={PAD} y2="150" stroke="var(--steel)" stroke-dasharray="3 3" />
		<line x1={PAD + shift} y1="34" x2={PAD + shift} y2="176" stroke="var(--clock)" stroke-dasharray="3 3" />
		<line x1={PAD} y1="184" x2={PAD + shift} y2="184" stroke="var(--clock)" />
		<line x1={PAD} y1="180" x2={PAD} y2="188" stroke="var(--clock)" />
		<line x1={PAD + shift} y1="180" x2={PAD + shift} y2="188" stroke="var(--clock)" />
		<text x={PAD + shift + 6} y="188" class="cap">shift = travel time</text>
		<text x={PAD} y="204" class="cap">one chip is about a microsecond, so about 293 metres of range.</text>
	</svg>

	<figcaption>
		The lock is sharp because the code is long, which is the same spread spectrum property from
		module 32: a weak signal still gives an accurate timing edge. What the receiver cannot tell
		from the code alone is how many whole milliseconds passed on the way, so the range it measures
		is the truth folded into a one millisecond window with a clock offset on top.
	</figcaption>
</figure>

<style>
	.pr {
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
