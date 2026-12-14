<script lang="ts">
	/**
	 * The ring buffer, drawn as a loop of slots with a read and a write cursor.
	 * The write cursor is ahead of the read cursor; the slots between them hold
	 * unread messages. Because the array is a loop, a cursor that walks off the
	 * end comes back to slot zero, which is what the mask does for free.
	 */
	const N = 8;
	const cx = 210;
	const cy = 155;
	const r = 104;
	const read = 2;
	const write = 6;

	function at(i: number): { x: number; y: number } {
		const angle = (-90 + i * (360 / N)) * (Math.PI / 180);
		return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
	}

	const slots = Array.from({ length: N }, (_, i) => {
		const p = at(i);
		// A slot is "used" if it sits between read and write on the forward arc.
		const span = (i - read + N) % N;
		const used = span >= 0 && span < (write - read + N) % N;
		return { i, ...p, used };
	});

	const rp = at(read);
	const wp = at(write);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>One loop, two cursors, no lock</h3>
		<p class="lede">A ring of eight slots with the read cursor behind the write cursor; the shaded slots hold unread messages.</p>
	</div>
	<svg
		viewBox="0 0 560 310"
		role="img"
		aria-label="A ring of eight slots with a read cursor and a write cursor; the slots between them hold unread messages"
	>
		{#each slots as s (s.i)}
			<circle class="slot" class:used={s.used} cx={s.x} cy={s.y} r="24" />
			<text class="idx" x={s.x} y={s.y + 4} text-anchor="middle">{s.i}</text>
		{/each}

		<circle class="cursor read" cx={rp.x} cy={rp.y} r="30" />
		<circle class="cursor write" cx={wp.x} cy={wp.y} r="30" />

		<line class="leader read-lead" x1={rp.x + 22} y1={rp.y - 20} x2="40" y2="40" />
		<text class="lbl read-lbl" x="40" y="32">read cursor</text>
		<line class="leader write-lead" x1={wp.x - 22} y1={wp.y - 20} x2="450" y2="40" />
		<text class="lbl write-lbl" x="392" y="32">write cursor</text>

		<text class="note" x="20" y="284">slot = index &amp; (N - 1). The cursors count messages ever,</text>
		<text class="note" x="20" y="300">so they never wrap; only the slot does.</text>
	</svg>
	<figcaption>
		The writer fills the next slot and moves its cursor; the reader drains the oldest and moves its own. Because each cursor is written by one thread only, the two never contend on a word, and the shaded region is the queue.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1.1rem 0.7rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 40rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.4rem 0 0;
	}
	.slot {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.4;
	}
	.slot.used {
		fill: color-mix(in oklab, var(--chart-2) 26%, var(--die));
		stroke: var(--chart-2);
	}
	.idx {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.cursor {
		fill: none;
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.cursor.read {
		stroke: var(--signal);
	}
	.cursor.write {
		stroke: var(--copper);
	}
	.leader {
		stroke-width: 1;
	}
	.leader.read-lead {
		stroke: var(--signal);
	}
	.leader.write-lead {
		stroke: var(--copper);
	}
	.lbl {
		font-family: var(--font-data);
		font-size: 11px;
	}
	.read-lbl {
		fill: var(--signal);
	}
	.write-lbl {
		fill: var(--copper);
	}
	.note {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
