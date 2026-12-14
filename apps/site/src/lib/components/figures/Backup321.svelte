<script lang="ts">
	/**
	 * The 3-2-1 rule, drawn. Three copies, on two kinds of media, with one offsite or
	 * offline. The offline copy is the point: a copy a running system can delete is
	 * not a backup, it is one more thing a compromise takes with it.
	 */
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Three, two, one</h3>
		<p class="lede">
			Three copies of the data, on two kinds of media, with one offsite or offline. Each part of
			the rule removes a specific way of losing everything at once.
		</p>
	</div>
	<svg viewBox="0 0 660 240" role="img" aria-label="Three copies of data: the live primary, a second copy on different media, and an offsite or offline copy, with a restore path back">
		<!-- primary -->
		<rect class="copy live" x="20" y="70" width="150" height="90" rx="10" />
		<text class="ct" x="95" y="102" text-anchor="middle">copy 1: live</text>
		<text class="cd" x="95" y="122" text-anchor="middle">the running database</text>
		<text class="cd" x="95" y="140" text-anchor="middle">media: block storage</text>

		<!-- replica -->
		<rect class="copy" x="255" y="40" width="150" height="70" rx="10" />
		<text class="ct" x="330" y="68" text-anchor="middle">copy 2: second</text>
		<text class="cd" x="330" y="88" text-anchor="middle">different media</text>

		<!-- offsite -->
		<rect class="copy offline" x="255" y="130" width="150" height="70" rx="10" />
		<text class="ct" x="330" y="158" text-anchor="middle">copy 3: offsite</text>
		<text class="cd" x="330" y="178" text-anchor="middle">offline, out of reach</text>

		<line class="flow" x1="170" y1="105" x2="255" y2="80" marker-end="url(#b50)" />
		<line class="flow" x1="170" y1="125" x2="255" y2="160" marker-end="url(#b50)" />
		<defs>
			<marker id="b50" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
				<path d="M0,0 L6,3 L0,6 Z" fill="var(--steel)" />
			</marker>
		</defs>

		<!-- restore -->
		<rect class="restore" x="470" y="78" width="170" height="74" rx="10" />
		<text class="ct" x="555" y="106" text-anchor="middle">restore</text>
		<text class="cd" x="555" y="126" text-anchor="middle">copy back and verify</text>
		<line class="flow back" x1="470" y1="100" x2="405" y2="78" marker-end="url(#b50)" />
		<line class="flow back" x1="470" y1="130" x2="405" y2="162" marker-end="url(#b50)" />

		<text class="note" x="20" y="205">offline means a separate account or physical media, so a compromised system cannot delete it</text>
	</svg>
	<figcaption>
		Three copies so one or two losses are survivable. Two kinds of media so one failure mode does not
		take both. One offsite or offline so a fire, a flood, or a stolen credential cannot reach every
		copy at once. And a restore path, because the copies are only worth the restore that has been
		tested. A backup you have never restored is a hope with a retention policy.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.8rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.6rem auto 0;
	}
	.copy {
		fill: color-mix(in oklab, var(--chart-2) 14%, var(--die));
		stroke: var(--chart-2);
		stroke-width: 1.3;
	}
	.copy.live {
		fill: color-mix(in oklab, var(--signal) 18%, var(--die));
		stroke: var(--signal);
	}
	.copy.offline {
		fill: color-mix(in oklab, var(--copper) 16%, var(--die));
		stroke: var(--copper);
	}
	.restore {
		fill: color-mix(in oklab, var(--chart-4) 16%, var(--die));
		stroke: var(--chart-4);
		stroke-width: 1.3;
		stroke-dasharray: 4 3;
	}
	.ct {
		font-family: var(--font-display);
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink);
	}
	.cd {
		font-family: var(--font-data);
		font-size: 9px;
		fill: var(--steel);
	}
	.flow {
		stroke: var(--steel);
		stroke-width: 1.2;
	}
	.flow.back {
		stroke-dasharray: 4 3;
	}
	.note {
		font-family: var(--font-body);
		font-size: 10px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
