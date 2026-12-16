<script lang="ts">
	/**
	 * Disk scheduling over the lab's queue. The same eight requests, from the same
	 * start cylinder, cost very different amounts of head movement depending on the
	 * order they are served. FCFS thrashes across the platter, SSTF always takes the
	 * nearest and can starve the far request, and SCAN sweeps like a lift. Pick a
	 * policy and read the total movement.
	 */
	const QUEUE = [98, 183, 37, 122, 14, 124, 65, 67];
	const START = 53;
	const MAX_CYL = 199;

	type Plan = { order: number[]; total: number };

	function fcfs(): Plan {
		let cur = START;
		let total = 0;
		const order: number[] = [];
		for (const r of QUEUE) {
			total += Math.abs(cur - r);
			cur = r;
			order.push(r);
		}
		return { order, total };
	}

	function sstf(): Plan {
		const pending = [...QUEUE];
		let cur = START;
		let total = 0;
		const order: number[] = [];
		while (pending.length) {
			let best = 0;
			for (let i = 1; i < pending.length; i++) {
				if (Math.abs(cur - pending[i]!) < Math.abs(cur - pending[best]!)) best = i;
			}
			const r = pending.splice(best, 1)[0]!;
			total += Math.abs(cur - r);
			cur = r;
			order.push(r);
		}
		return { order, total };
	}

	function scan(): Plan {
		const up = QUEUE.filter((r) => r >= START).sort((a, b) => a - b);
		const down = QUEUE.filter((r) => r < START).sort((a, b) => b - a);
		let cur = START;
		let total = 0;
		const order: number[] = [];
		for (const r of up) {
			total += Math.abs(cur - r);
			cur = r;
			order.push(r);
		}
		total += Math.abs(cur - MAX_CYL);
		cur = MAX_CYL;
		for (const r of down) {
			total += Math.abs(cur - r);
			cur = r;
			order.push(r);
		}
		return { order, total };
	}

	const PLANS: Record<string, { label: string; run: () => Plan }> = {
		fcfs: { label: 'FCFS', run: fcfs },
		sstf: { label: 'SSTF', run: sstf },
		scan: { label: 'SCAN', run: scan },
	};

	let policy = $state<'fcfs' | 'sstf' | 'scan'>('fcfs');
	const plan = $derived(PLANS[policy]!.run());

	// Geometry: cylinders across, service order down.
	const W = 560;
	const H = 264;
	const PADL = 44;
	const PADR = 16;
	const PADT = 16;
	const PADB = 30;
	const plotW = W - PADL - PADR;
	const plotH = H - PADT - PADB;
	const steps = QUEUE.length;
	const sx = (cyl: number) => PADL + (cyl / MAX_CYL) * plotW;
	const sy = (step: number) => PADT + (step / steps) * plotH;

	const path = $derived(
		[{ cyl: START, step: 0 }, ...plan.order.map((cyl, i) => ({ cyl, step: i + 1 }))]
			.map((p, i) => `${i ? 'L' : 'M'} ${sx(p.cyl).toFixed(1)} ${sy(p.step).toFixed(1)}`)
			.join(' '),
	);
	const xTicks = [0, 50, 100, 150, 199];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The order you serve the queue sets the head movement</h3>
		<p class="lede">
			Eight requests, the head at cylinder 53. Pick a policy and watch the sweep. Same work, very
			different distance travelled.
		</p>
	</div>

	<div class="controls" role="group" aria-label="Disk scheduling policy">
		{#each Object.entries(PLANS) as [key, p] (key)}
			<button
				type="button"
				aria-pressed={policy === key}
				onclick={() => (policy = key as 'fcfs' | 'sstf' | 'scan')}
			>
				{p.label}
			</button>
		{/each}
	</div>

	<svg
		viewBox={`0 0 ${W} ${H}`}
		role="img"
		aria-label={`Head movement under ${PLANS[policy]!.label}: total ${plan.total} cylinders`}
	>
		{#each xTicks as c (c)}
			<line x1={sx(c)} y1={PADT} x2={sx(c)} y2={PADT + plotH} stroke="var(--hairline)" stroke-width="0.6" />
			<text x={sx(c)} y={H - PADB + 16} text-anchor="middle" class="tick">{c}</text>
		{/each}

		<path d={path} fill="none" stroke="var(--signal)" stroke-width="2" stroke-linejoin="round" />
		<circle cx={sx(START)} cy={sy(0)} r="4.5" fill="var(--clock)" stroke="var(--die)" stroke-width="1.5" />
		{#each plan.order as cyl, i (i)}
			<circle cx={sx(cyl)} cy={sy(i + 1)} r="4" fill="var(--signal)" stroke="var(--die)" stroke-width="1.5" />
		{/each}

		<text x={10} y={PADT + 4} class="tick">first</text>
		<text x={10} y={PADT + plotH + 4} class="tick">last</text>
		<text x={W - PADR} y={H - 4} text-anchor="end" class="axis">cylinder</text>
	</svg>

	<div class="readout" aria-live="polite">
		<span>Policy</span><b>{PLANS[policy]!.label}</b>
		<span class="op">·</span>
		<span>Total movement</span><b class="tabular">{plan.total} cylinders</b>
		<span class="op">·</span>
		<span>Order</span><b class="tabular">{plan.order.join(' ')}</b>
	</div>

	<figcaption>
		FCFS serves the queue in arrival order and makes the head run back and forth: 640 cylinders.
		SSTF always takes the nearest request and nearly cuts that, to 236, at the risk of starving the
		far one. SCAN sweeps like a lift and bounds the worst case at 331. The ordering is a real,
		measurable optimization and it costs nothing but a sort, which is why the kernel reorders the
		pending requests at all.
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
		max-width: 42rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
		margin: 0.7rem 0 0.2rem;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.controls button[aria-pressed='true'] {
		border-color: var(--signal);
		color: var(--signal);
		background: color-mix(in oklab, var(--signal) 10%, var(--die));
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 46rem;
		margin: 0.4rem auto 0;
	}
	.tick,
	.axis {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	.readout {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		font-size: 0.82rem;
		color: var(--steel);
		flex-wrap: wrap;
		margin-top: 0.5rem;
	}
	.readout b {
		font-size: 1rem;
		color: var(--ink);
	}
	.op {
		color: var(--hairline-strong);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
