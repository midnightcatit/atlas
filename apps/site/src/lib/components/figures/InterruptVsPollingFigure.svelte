<script lang="ts">
	/**
	 * Two ways to learn a device is ready. Interrupt-driven: the CPU sleeps and a
	 * device raises an interrupt, so the CPU is almost idle but pays a small
	 * wake-up cost. Poll-driven: the CPU spins checking a status register, so it
	 * burns a core but reacts the moment data is there. Drawn as two timelines,
	 * with the busy part shaded.
	 */
</script>

<figure class="schematic">
	<svg
		viewBox="0 0 700 250"
		role="img"
		aria-label="Two timelines comparing interrupt-driven I/O, where the CPU sleeps until an interrupt, with poll-driven I/O, where the CPU is busy checking a status register"
	>
		<defs>
			<marker
				id="m2m-arrow-ivp"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="7"
				markerHeight="7"
				orient="auto-start-reverse"
			>
				<path d="M0 0 L10 5 L0 10 z" fill="var(--copper)" />
			</marker>
		</defs>

		<!-- Interrupt-driven -->
		<text class="panel" x="20" y="26">interrupt-driven: CPU sleeps, device raises an interrupt</text>
		<rect class="sleep" x="20" y="42" width="520" height="22" rx="4" />
		<text class="band" x="180" y="57">CPU idle (blocked)</text>
		<rect class="work" x="540" y="42" width="140" height="22" rx="4" />
		<text class="band" x="610" y="57">handler</text>
		<line class="sig" x1="540" y1="30" x2="540" y2="42" marker-end="url(#m2m-arrow-ivp)" />
		<text class="edge" x="540" y="22" text-anchor="middle">interrupt</text>
		<text class="note" x="20" y="84">low CPU busy, small wake-up and handler latency, the core is free for other work.</text>

		<!-- Poll-driven -->
		<text class="panel" x="20" y="136">poll-driven: CPU spins checking the status register</text>
		<rect class="work" x="20" y="152" width="660" height="22" rx="4" />
		{#each Array.from({ length: 33 }, (_, i) => i) as i (i)}
			<line class="tickmark" x1={26 + i * 20} y1="152" x2={26 + i * 20} y2="174" />
		{/each}
		<text class="band" x="220" y="167">CPU busy: read status, branch, repeat</text>
		<line class="sig" x1="540" y1="140" x2="540" y2="152" marker-end="url(#m2m-arrow-ivp)" />
		<text class="edge" x="540" y="132" text-anchor="middle">data ready</text>
		<text class="note" x="20" y="190">
			highest CPU cost, and the latency is the poll interval:
		</text>
		<text class="note" x="20" y="204">you notice readiness no sooner than the next check.</text>
		<text class="note" x="20" y="220">
			the trade is old and sharp: polling spends a core to save microseconds,
		</text>
		<text class="note" x="20" y="234">interrupts save the core and spend the microseconds.</text>
	</svg>
	<figcaption>
		Polling wins on latency and loses on CPU; interrupts win on CPU and lose a little on latency. A
		latency-sensitive path polls a dedicated core; a busy server takes interrupts so the core stays
		shared.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.8rem 1rem 0.6rem;
	}
	.schematic svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 44rem;
		margin: 0 auto;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.panel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.sleep {
		fill: color-mix(in oklab, var(--signal) 12%, var(--die));
	}
	.work {
		fill: color-mix(in oklab, var(--copper) 20%, var(--die));
	}
	.tickmark {
		stroke: color-mix(in oklab, var(--copper) 55%, var(--die));
		stroke-width: 1;
	}
	.band {
		font-family: var(--font-body);
		font-size: 10px;
		fill: var(--ink);
	}
	.sig {
		stroke: var(--copper);
		stroke-width: 1.6;
	}
	.edge {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--copper);
	}
	.note {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--steel);
	}
</style>
