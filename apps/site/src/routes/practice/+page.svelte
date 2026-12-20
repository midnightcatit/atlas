<script lang="ts">
	import Practice from '$lib/components/Practice.svelte';
	import { buildReviewIndex, type ReviewCheck } from '$lib/review-index';
	import { session } from '$lib/session.svelte';
	import { visibleModules } from '$lib/visible';

	/**
	 * The practice drill. The item set is the same review index the review page
	 * builds, and it is built here on the client so the private pages' questions
	 * are absent rather than merely hidden: only the modules the session may see
	 * are walked, and the designs load one at a time, so a reader without a session
	 * never has the private pages named in a question or a link.
	 */
	let items = $state<ReviewCheck[]>([]);
	let ready = $state(false);

	$effect(() => {
		const mods = visibleModules(session);
		let live = true;
		buildReviewIndex(mods).then((all) => {
			if (live) {
				items = all;
				ready = true;
			}
		});
		return () => {
			live = false;
		};
	});
</script>

<Practice {items} {ready} />

<p class="back-to">
	Prefer to go at your own pace? <a href="/review">The review queue</a> brings each item back on a
	schedule.
</p>

<style>
	.back-to {
		max-width: 46rem;
		margin: 2rem 0 0;
		font-size: 0.9rem;
		color: var(--steel);
	}
	.back-to a {
		color: var(--signal);
	}
</style>
