<script lang="ts">
	import type { Quiz } from '$lib/content';

	/**
	 * A short quiz on one concept: a question, two to four options with one
	 * correct, and an explanation revealed once an answer is chosen. The options
	 * are native radios, so the group is reachable by keyboard, moves with the
	 * arrow keys, and announces its own state. The explanation sits in a region
	 * that is always sized, so revealing it does not move the options or anything
	 * below. It is authored as a `:::quiz` block and rendered here by GatedProse.
	 */
	let { quiz }: { quiz: Quiz } = $props();

	let chosen = $state<number | null>(null);
	const answered = $derived(chosen !== null);

	// One radio-group name per instance, so two quizzes on a page never share one.
	const group = `quiz-${Math.random().toString(36).slice(2, 9)}`;

	function choose(i: number) {
		chosen = i;
	}
	function reset() {
		chosen = null;
	}
</script>

<div class="quiz">
	<fieldset>
		<legend class="quiz-question">{@html quiz.question}</legend>
		<ul class="quiz-options">
			{#each quiz.options as option, i (i)}
				{@const state = !answered
					? ''
					: i === quiz.correct
						? ' is-correct'
						: chosen === i
							? ' is-wrong'
							: ''}
				<li class="quiz-option{state}">
					<label>
						<input
							type="radio"
							name={group}
							value={i}
							checked={chosen === i}
							onchange={() => choose(i)}
						/>
						<span class="marker" aria-hidden="true"
							>{answered && i === quiz.correct ? '✓' : answered && chosen === i ? '✕' : ''}</span
						>
						<span class="option-text">{@html option}</span>
					</label>
				</li>
			{/each}
		</ul>

		<div class="quiz-reveal" aria-live="polite">
			<div class="layer prompt" class:is-hidden={answered} aria-hidden={answered}>
				<p>Pick an option to see why the answer is right.</p>
			</div>
			<div class="layer explain" class:is-hidden={!answered} aria-hidden={!answered}>
				<p class="verdict">{answered ? (chosen === quiz.correct ? 'Correct.' : 'Not quite.') : ''}</p>
				<p class="explain-text">{@html quiz.explain}</p>
				<button type="button" class="retry" onclick={reset}>Try again</button>
			</div>
		</div>
	</fieldset>
</div>

<style>
	.quiz {
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--signal);
		border-radius: var(--radius);
		background: var(--die);
		margin: 1.4rem 0;
	}
	.quiz fieldset {
		border: 0;
		margin: 0;
		padding: 0.9rem 1rem 1rem;
	}
	.quiz-question {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: var(--t-2);
		line-height: 1.4;
		color: var(--ink);
		padding: 0;
	}
	.quiz-options {
		list-style: none;
		margin: 0.8rem 0 0;
		padding: 0;
		display: grid;
		gap: 0.35rem;
	}
	.quiz-option label {
		display: grid;
		grid-template-columns: auto 1.1rem 1fr;
		align-items: baseline;
		gap: 0.55rem;
		padding: 0.45rem 0.6rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			background 0.15s ease;
	}
	.quiz-option label:hover {
		border-color: var(--hairline-strong);
	}
	.quiz-option input {
		margin: 0;
		accent-color: var(--signal);
	}
	.quiz-option input:focus-visible + .marker {
		outline: 2px solid var(--signal);
		outline-offset: 2px;
		border-radius: 999px;
	}
	.marker {
		justify-self: center;
		font-family: var(--font-data);
		font-size: 0.8rem;
	}
	.option-text {
		color: var(--ink);
		font-size: 0.95rem;
		line-height: 1.5;
	}
	.quiz-option.is-correct {
		border-color: var(--signal);
		background: var(--wash);
	}
	.quiz-option.is-correct .marker {
		color: var(--signal);
	}
	.quiz-option.is-wrong {
		border-color: var(--copper);
	}
	.quiz-option.is-wrong .marker {
		color: var(--copper);
	}

	/* The reveal and the prompt share one grid cell, so the region is always as
	   tall as the longer of the two and revealing the explanation shifts nothing. */
	.quiz-reveal {
		display: grid;
		margin-top: 0.9rem;
		padding-top: 0.8rem;
		border-top: 1px solid var(--hairline);
		min-height: 6rem;
	}
	.quiz-reveal .layer {
		grid-area: 1 / 1;
	}
	.quiz-reveal .layer.is-hidden {
		visibility: hidden;
	}
	.verdict {
		margin: 0 0 0.3rem;
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--signal);
		/* Reserve the line even before an answer, so the height never changes. */
		min-height: 1em;
	}
	.prompt p,
	.explain-text {
		color: var(--steel);
		font-size: 0.95rem;
		line-height: 1.6;
	}
	.explain-text {
		margin: 0;
	}
	.retry {
		margin-top: 0.6rem;
		font: inherit;
		font-family: var(--font-data);
		font-size: var(--t-0);
		padding: 0.3rem 0.7rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--steel);
		cursor: pointer;
	}
	.retry:hover {
		color: var(--signal);
		border-color: var(--signal);
	}
</style>
