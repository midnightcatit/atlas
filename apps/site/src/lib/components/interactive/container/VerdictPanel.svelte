<script lang="ts">
	import type { Verdict } from './verdict';

	/**
	 * The verdict panel: the live answer for one operation. It says whether the
	 * operation is possible, why, and what it costs. The same panel is used in both
	 * modes, so the reasoning reads the same whether the reader is watching or
	 * driving.
	 */
	let { verdict, label = 'This operation' }: { verdict: Verdict; label?: string } = $props();
</script>

<div class="verdict" class:valid={verdict.valid} class:invalid={!verdict.valid} role="status">
	<div class="top">
		<span class="label">{label}</span>
		<span class="status">{verdict.valid ? 'Valid' : 'Not possible'}</span>
	</div>
	<p class="why">{verdict.why}</p>
	<div class="cost">
		<span class="cost-label">Cost</span>
		<b class="tabular">{verdict.cost}</b>
	</div>
</div>

<style>
	.verdict {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		padding: 0.7rem 0.85rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
	}
	.verdict.valid {
		border-color: color-mix(in oklab, var(--chart-4) 50%, var(--hairline));
	}
	.verdict.invalid {
		border-color: color-mix(in oklab, var(--copper) 55%, var(--hairline));
	}
	.top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.6rem;
	}
	.label {
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.status {
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.verdict.valid .status {
		color: var(--chart-4);
	}
	.verdict.invalid .status {
		color: var(--copper);
	}
	.why {
		margin: 0;
		font-size: 0.86rem;
		color: var(--ink);
	}
	.cost {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
	}
	.cost-label {
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.cost b {
		font-size: 0.95rem;
		color: var(--ink);
	}
</style>
