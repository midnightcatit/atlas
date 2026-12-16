<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * An SLO as an error budget. Set the requests in the window, how many failed, and
	 * the target, and read the availability, the budget the target leaves you, what
	 * is left of it, and the burn rate. A burn rate of one spends the budget exactly
	 * over the window, and the page goes out at two.
	 *
	 * The arithmetic is the lab's; the alert threshold is its default of two.
	 */
	const inputs = [
		{
			id: 'total',
			label: 'requests in window',
			min: 100,
			max: 100000,
			step: 100,
			value: 1000,
			unit: '',
		},
		{ id: 'bad', label: 'bad requests', min: 0, max: 5000, step: 1, value: 4, unit: '' },
		{ id: 'target', label: 'SLO target', min: 80, max: 99.9, step: 0.1, value: 99, unit: '%' },
	];

	function readout(values: Record<string, number>) {
		const total = Math.max(1, values.total ?? 1);
		const bad = Math.min(values.bad ?? 0, total);
		const target = values.target ?? 99;
		const budget = (1 - target / 100) * total;
		const remaining = budget - bad;
		const burn = bad / total / (1 - target / 100);
		return [
			{ label: 'availability', value: `${(((total - bad) / total) * 100).toFixed(2)}%` },
			{ label: 'error budget', value: budget.toFixed(1) },
			{ label: 'budget remaining', value: remaining.toFixed(1) },
			{ label: 'burn rate', value: burn.toFixed(2) },
			{ label: 'alert', value: burn >= 2 ? 'page' : 'quiet' },
		];
	}
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Turn an SLO into a budget</h3>
		<p class="lede">
			Set the window, the bad requests, and the target. A target of 99.9 percent is a budget of the
			failures you are allowed, and the burn rate says how fast you are spending it. At two the
			pager fires.
		</p>
	</div>

	<Sandbox {inputs} {readout} />

	<figcaption>
		The useful part is what follows from the number. A risky deploy is a decision to spend some of
		the budget, and when it is gone the move is to stop changing things and fix reliability. A team
		that aims for a hundred percent has no budget and so no room to ship.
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
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
