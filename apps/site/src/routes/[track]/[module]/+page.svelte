<script lang="ts">
	import ModuleArticle from '$lib/components/ModuleArticle.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<ModuleArticle
	mod={data.module}
	meta={data.meta}
	segments={data.segments}
	headings={data.headings}
	quizzes={data.quizzes}
	hurry={data.hurry}
	beginner={data.beginner}
/>
