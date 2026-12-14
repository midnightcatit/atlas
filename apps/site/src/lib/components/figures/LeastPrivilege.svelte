<script lang="ts">
	/**
	 * Two roles, same job, different reach. The wildcard role can touch every action
	 * on every resource, so a leaked credential is a whole-account problem. The scoped
	 * role touches one action on one resource, so the same leak is a small problem.
	 * Least privilege is the difference between the two circles.
	 */
	const wildcard = { label: 's3:* on *', reach: 0.92, cls: 'wide' };
	const scoped = { label: 's3:GetObject on one bucket', reach: 0.16, cls: 'narrow' };
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Least privilege is the size of the blast radius</h3>
		<p class="lede">
			The same leaked credential, two roles. What changes is not whether it leaks but how many
			resources the leak can reach.
		</p>
	</div>
	<svg viewBox="0 0 660 280" role="img" aria-label="A wildcard role reaching almost every resource, next to a narrowly scoped role reaching one, showing the difference in blast radius">
		<rect class="plane" x="12" y="30" width="306" height="228" rx="10" />
		<rect class="plane" x="342" y="30" width="306" height="228" rx="10" />
		<text class="ptitle" x="28" y="54">wildcard role</text>
		<text class="ptitle" x="358" y="54">scoped role</text>

		<!-- resource dots, left -->
		{#each Array(5 * 5) as _, i (i)}
			{@const cx = 70 + (i % 5) * 46}
			{@const cy = 96 + Math.floor(i / 5) * 38}
			<circle class="res" cx={cx} cy={cy} r="7" />
		{/each}
		<circle class="reach wide" cx="168" cy="168" r={wildcard.reach * 120} />
		<text class="rlabel" x="28" y="248">{wildcard.label}</text>

		<!-- resource dots, right -->
		{#each Array(5 * 5) as _, i (i)}
			{@const cx = 400 + (i % 5) * 46}
			{@const cy = 96 + Math.floor(i / 5) * 38}
			<circle class="res" cx={cx} cy={cy} r="7" />
		{/each}
		<circle class="reach narrow" cx="446" cy="96" r={scoped.reach * 120} />
		<circle class="res on" cx="446" cy="96" r="7" />
		<text class="rlabel" x="358" y="248">{scoped.label}</text>
	</svg>
	<figcaption>
		The wildcard role is the shape most likely to ship by accident, because `s3:*` on `*` is shorter
		to write than the list it replaces. Its reach is the whole account, so one leaked key, one
		over-broad CI job, or one confused-deputy bug is an account-wide event. The scoped role on the
		right does the same job with a fraction of the reach, and the leak, when it comes, stays small.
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
	.plane {
		fill: var(--sunken);
		stroke: var(--hairline);
	}
	.ptitle {
		font-family: var(--font-display);
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink);
	}
	.res {
		fill: color-mix(in oklab, var(--chart-2) 30%, var(--die));
		stroke: var(--chart-2);
		stroke-width: 1;
	}
	.res.on {
		fill: var(--signal);
		stroke: var(--die);
		stroke-width: 2;
	}
	.reach {
		fill: none;
		stroke-width: 1.4;
		stroke-dasharray: 4 4;
	}
	.reach.wide {
		stroke: var(--copper);
		fill: color-mix(in oklab, var(--copper) 12%, transparent);
	}
	.reach.narrow {
		stroke: var(--signal);
		fill: color-mix(in oklab, var(--signal) 14%, transparent);
	}
	.rlabel {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
