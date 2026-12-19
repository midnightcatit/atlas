<script lang="ts">
	/**
	 * The try-it-yourself gate on a design page. It shows the exercise first, in a
	 * collapsible section, and holds the real design below it out of sight until
	 * the reader is past the exercise or opens it on purpose. Passing the check
	 * turns the line under the exercise into a "compare with the design" control; a
	 * reader who does not want to build anything opens the design as it stands.
	 *
	 * A design with no exercise renders its content straight through, unchanged.
	 *
	 * The real design stays in the document while it is held back, laid out at its
	 * full width and only made invisible, so it is still in the served HTML and a
	 * bot or a reader without JavaScript still gets it. It is taken out of the tab
	 * order and the accessibility tree with `inert`, and the map measures itself at
	 * the right width, so it draws correctly the moment it is shown.
	 */
	import type { Snippet } from 'svelte';
	import BuildYourOwn from './BuildYourOwn.svelte';
	import type { CanvasExercise, CheckResult } from './buildModel';

	let { exercise, children }: { exercise?: CanvasExercise; children: Snippet } = $props();

	/** Set once the reader's arrangement has passed the check, and kept. */
	let passed = $state(false);
	/** Whether the real design is shown. */
	let revealed = $state(false);

	function onResult(result: CheckResult | null) {
		if (result?.pass) passed = true;
	}
</script>

{#if exercise}
	<section class="practice" aria-labelledby="practice-title">
		<details class="try" open>
			<summary>
				<span class="eyebrow">Try it yourself</span>
				<span id="practice-title" class="try-title">Build it before you read it</span>
			</summary>
			<div class="try-body">
				<p class="try-lede">
					The design below meets this goal one way. Build your own first, then compare. The canvas
					reads the pieces and the wiring, not the names.
				</p>
				<BuildYourOwn {exercise} {onResult} />
			</div>
		</details>

		{#if !revealed}
			<div class="reveal">
				<p class="reveal-line">
					{passed
						? 'You built a shape that meets the goal. Compare it with the design below.'
						: 'Not building it? Open the design and read it as it stands.'}
				</p>
				<button type="button" class="reveal-btn" onclick={() => (revealed = true)}>
					{passed ? 'Compare with the design' : 'Show the design'}
				</button>
			</div>
		{/if}

		<div class="design-gate" class:held-back={!revealed} inert={!revealed}>
			{@render children()}
		</div>
	</section>
{:else}
	{@render children()}
{/if}

<style>
	.practice {
		display: block;
	}

	.try {
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--signal);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1.1rem 1.1rem;
	}
	.try > summary {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		cursor: pointer;
		list-style: none;
	}
	.try > summary::-webkit-details-marker {
		display: none;
	}
	.try > summary:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 3px;
		border-radius: 4px;
	}
	.eyebrow {
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--signal);
	}
	.try-title {
		font-size: 1.05rem;
		font-weight: 600;
		color: var(--ink);
	}
	.try-body {
		margin-top: 0.9rem;
	}
	.try-lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}

	.reveal {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.7rem;
		margin-top: 0.9rem;
	}
	.reveal-line {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
	}
	.reveal-btn {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: var(--ink);
		color: var(--die);
		font: inherit;
		font-size: 0.82rem;
		padding: 0.35rem 0.95rem;
		cursor: pointer;
	}
	.reveal-btn:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.reveal-btn:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 2px;
	}

	.design-gate {
		margin-top: 1.4rem;
	}
	/* Held back: laid out at full width, so the map measures correctly, but not
	   painted and not reachable by keyboard or a screen reader. */
	.design-gate.held-back {
		max-height: 0;
		overflow: hidden;
		visibility: hidden;
		margin-top: 0;
	}
</style>
