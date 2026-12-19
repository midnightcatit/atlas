<script lang="ts">
	import { redactGatedLinks } from '$lib/gated';
	import { session } from '$lib/session.svelte';
	import { splitQuizMarkers, type Quiz } from '$lib/content';
	import QuizView from '$lib/components/Quiz.svelte';

	/**
	 * Rendered prose with the pages the reader may not open held back. Content is
	 * authored in the repo and can link a private page in its own words (the
	 * runtime intro lists the whole track), so every prose block goes through here
	 * and a reader whose session does not meet a link's tier never has the page
	 * named to them. For an admin, who may open everything, the prose renders as
	 * written.
	 *
	 * The same block carries the quizzes: a `:::quiz` block becomes a
	 * `<!--quiz:N-->` marker in the html, and this splits the block on those
	 * markers and renders the quiz component in place, so a quiz sits where the
	 * author put it, in order with the prose around it.
	 */
	let { html, quizzes = [] }: { html: string; quizzes?: readonly Quiz[] } = $props();

	const parts = $derived(splitQuizMarkers(html, quizzes));
</script>

{#each parts as part, i (i)}
	{#if part.kind === 'html'}
		{@html redactGatedLinks(part.html, session)}
	{:else}
		<QuizView quiz={part.quiz} />
	{/if}
{/each}
