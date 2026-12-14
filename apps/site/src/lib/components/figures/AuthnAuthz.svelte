<script lang="ts">
	/**
	 * Two gates, in order. Authentication answers who is making the request; a
	 * credential proves it. Authorization answers what that identity may do, and a
	 * policy decides. The second gate assumes the first has passed, and neither one
	 * looks at which network the request came from.
	 */
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Who, then what</h3>
		<p class="lede">
			A request passes two gates. The first proves identity, the second decides the action. A
			failure at either one stops the request, and the reasons are different.
		</p>
	</div>
	<svg viewBox="0 0 660 300" role="img" aria-label="A request passing an authentication gate that proves identity and an authorization gate that decides the action, before reaching a resource">
		<!-- request -->
		<rect class="req" x="12" y="128" width="92" height="40" rx="6" />
		<text class="box" x="58" y="153" text-anchor="middle">request</text>
		<line class="arrow" x1="104" y1="148" x2="140" y2="148" marker-end="url(#a48)" />
		<defs>
			<marker id="a48" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
				<path d="M0,0 L6,3 L0,6 Z" fill="var(--steel)" />
			</marker>
		</defs>

		<!-- authentication gate -->
		<rect class="gate authn" x="142" y="70" width="176" height="156" rx="10" />
		<text class="gate-title" x="230" y="98" text-anchor="middle">Authentication</text>
		<text class="gate-q" x="230" y="118" text-anchor="middle">who are you?</text>
		<rect class="chip" x="160" y="132" width="140" height="24" rx="12" />
		<text class="chip-t" x="230" y="148" text-anchor="middle">password</text>
		<rect class="chip" x="160" y="162" width="140" height="24" rx="12" />
		<text class="chip-t" x="230" y="178" text-anchor="middle">a device or key (MFA)</text>
		<rect class="chip" x="160" y="192" width="140" height="24" rx="12" />
		<text class="chip-t" x="230" y="208" text-anchor="middle">a signed token</text>

		<line class="arrow" x1="318" y1="148" x2="352" y2="148" marker-end="url(#a48)" />

		<!-- authorization gate -->
		<rect class="gate authz" x="354" y="70" width="176" height="156" rx="10" />
		<text class="gate-title" x="442" y="98" text-anchor="middle">Authorization</text>
		<text class="gate-q" x="442" y="118" text-anchor="middle">may you do this?</text>
		<rect class="chip" x="372" y="132" width="140" height="24" rx="12" />
		<text class="chip-t" x="442" y="148" text-anchor="middle">identity + action</text>
		<rect class="chip" x="372" y="162" width="140" height="24" rx="12" />
		<text class="chip-t" x="442" y="178" text-anchor="middle">+ resource</text>
		<rect class="chip deny" x="372" y="192" width="140" height="24" rx="12" />
		<text class="chip-t" x="442" y="208" text-anchor="middle">default: deny</text>

		<line class="arrow" x1="530" y1="148" x2="564" y2="148" marker-end="url(#a48)" />
		<rect class="res" x="564" y="128" width="84" height="40" rx="6" />
		<text class="box" x="606" y="148" text-anchor="middle">resource</text>
		<text class="res-note" x="606" y="163" text-anchor="middle">served</text>
	</svg>
	<figcaption>
		The gates are separate on purpose. Authentication can be perfect and the request still
		unauthorized, because a valid identity with the wrong role is a deny. And neither gate asks where
		the request came from, which is the point of zero trust: being inside the network is not an
		identity and buys nothing on its own.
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
	.req,
	.res {
		fill: color-mix(in oklab, var(--chart-2) 18%, var(--die));
		stroke: var(--chart-2);
		stroke-width: 1.3;
	}
	.box {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--ink);
	}
	.gate {
		fill: var(--sunken);
		stroke-width: 1.4;
	}
	.gate.authn {
		stroke: var(--signal);
	}
	.gate.authz {
		stroke: var(--chart-3);
	}
	.gate-title {
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 600;
		fill: var(--ink);
	}
	.gate-q {
		font-family: var(--font-body);
		font-size: 10.5px;
		fill: var(--steel);
	}
	.chip {
		fill: color-mix(in oklab, var(--signal) 16%, var(--die));
		stroke: var(--signal);
		stroke-width: 1;
	}
	.chip.deny {
		fill: color-mix(in oklab, var(--copper) 18%, var(--die));
		stroke: var(--copper);
	}
	.chip-t {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--ink);
	}
	.res-note {
		font-family: var(--font-body);
		font-size: 8.5px;
		fill: var(--steel);
	}
	.arrow {
		stroke: var(--steel);
		stroke-width: 1.3;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
