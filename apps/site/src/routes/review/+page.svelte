<script lang="ts">
	import { load, dueItems, mark, count, type ReviewState } from '$lib/review';
	import { buildReviewIndex, type ReviewCheck } from '$lib/review-index';
	import { session } from '$lib/session.svelte';
	import { visibleModules } from '$lib/visible';

	type Check = ReviewCheck;

	// Built on the client from the modules the reader may see, so the private
	// pages' questions are absent rather than merely hidden. It is async because a
	// design's body is loaded on its own; the index fills in once the reads settle.
	const STARTER = 10;
	const DAY_MS = 24 * 60 * 60 * 1000;
	const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	let index = $state<ReviewCheck[]>([]);
	let schedule = $state<ReviewState>({});
	let now = $state(0);
	let loaded = $state(false);
	let trackFilter = $state('all');
	let lastMessage = $state('');

	$effect(() => {
		const mods = visibleModules(session);
		let live = true;
		buildReviewIndex(mods).then((items) => {
			if (live) index = items;
		});
		return () => {
			live = false;
		};
	});

	$effect(() => {
		schedule = load();
		now = Date.now();
		loaded = true;
	});

	function startOfDay(ms: number): number {
		const d = new Date(ms);
		d.setHours(0, 0, 0, 0);
		return d.getTime();
	}

	function formatDay(ms: number): string {
		const d = new Date(ms);
		return `${WEEKDAYS[d.getDay()] ?? ''} ${d.getDate()} ${MONTHS[d.getMonth()] ?? ''}`;
	}

	function relativeDay(ms: number, from: number): string {
		const days = Math.round((startOfDay(ms) - startOfDay(from)) / DAY_MS);
		if (days <= 0) return 'today';
		if (days === 1) return 'tomorrow';
		return `in ${days} days`;
	}

	/** Take one item from each track in turn, so a sample spreads across the site. */
	function sampleAcrossTracks(items: Check[], n: number): Check[] {
		const groups = new Map<string, Check[]>();
		for (const item of items) {
			const bucket = groups.get(item.track);
			if (bucket) bucket.push(item);
			else groups.set(item.track, [item]);
		}
		const buckets = [...groups.values()];
		const out: Check[] = [];
		let progressed = true;
		while (out.length < n && progressed) {
			progressed = false;
			for (const bucket of buckets) {
				if (out.length >= n) break;
				const next = bucket.shift();
				if (next) {
					out.push(next);
					progressed = true;
				}
			}
		}
		return out;
	}

	const trackOptions = $derived.by(() => {
		const seen = new Map<string, string>();
		for (const item of index) if (!seen.has(item.track)) seen.set(item.track, item.trackLabel);
		return [...seen.entries()].map(([value, label]) => ({ value, label }));
	});

	const filtered = $derived(
		trackFilter === 'all' ? index : index.filter((item) => item.track === trackFilter)
	);

	const due = $derived(dueItems(schedule, filtered, now));

	const upcoming = $derived.by(() =>
		filtered
			.filter((item) => {
				const record = schedule[item.key];
				return record != null && record.due > now;
			})
			.sort((a, b) => (schedule[a.key]?.due ?? 0) - (schedule[b.key]?.due ?? 0))
	);

	// A fixed first-visit sample, spread across the tracks, so a new reader gets
	// ten to start with rather than the whole set at once.
	const starter = $derived(sampleAcrossTracks(filtered, STARTER));
	const starterKeys = $derived(new Set(starter.map((item) => item.key)));

	// Today's batch: what is due, then any unmarked starter questions, so marking
	// one does not make the sample vanish.
	const todayBatch = $derived.by(() => {
		const dueKeys = new Set(due.map((item) => item.key));
		const filler = filtered.filter(
			(item) => starterKeys.has(item.key) && schedule[item.key] == null && !dueKeys.has(item.key)
		);
		return [...due, ...filler];
	});
	const todayKeys = $derived(new Set(todayBatch.map((item) => item.key)));

	const notYetDue = $derived.by(() =>
		filtered.filter((item) => {
			const record = schedule[item.key];
			const notDue = record == null || record.due > now;
			return notDue && !todayKeys.has(item.key);
		})
	);

	const dueNow = $derived(due.length);
	const comingUp = $derived(upcoming.length);
	const markedCount = $derived(filtered.filter((item) => schedule[item.key] != null).length);
	const dayGroups = $derived.by(() => {
		const map = new Map<number, number>();
		for (const item of upcoming) {
			const day = startOfDay(schedule[item.key]?.due ?? now);
			map.set(day, (map.get(day) ?? 0) + 1);
		}
		return [...map.entries()]
			.sort((a, b) => a[0] - b[0])
			.map(([day, n]) => ({ day, n }));
	});

	const firstVisit = $derived(loaded && count(schedule) === 0);
	const nextDue = $derived(upcoming[0] ?? null);

	function rate(item: Check, rating: 'again' | 'got') {
		schedule = mark(item.key, rating);
		now = Date.now();
		const record = schedule[item.key];
		const when = record ? relativeDay(record.due, now) : 'soon';
		lastMessage = `${rating === 'again' ? 'Set back to the start' : 'Got it'}. Comes back ${when}.`;
	}
</script>

<svelte:head>
	<title>Review · metal to market</title>
	<meta
		name="description"
		content="The self-check questions from every module, journey and design, brought back on a schedule so they stick."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Review</p>
	<h1>What comes back</h1>
	<p class="lede">
		The self-check questions from across the site, brought back on a schedule. Mark one as known and it
		returns after a delay, twice as long each time you get it right, so the ones you know fade out and
		the ones you do not keep coming round.
	</p>
	<p class="to-drill">
		Want to be quizzed instead? <a href="/practice">Start a practice drill →</a>
	</p>
</header>

<div class="module-grid">
	<nav class="outline" aria-label="Jump to a section">
		<p class="eyebrow">Sections</p>
		<ul>
			<li><a href="#today">Today</a></li>
			<li><a href="#coming-up">Coming up</a></li>
			<li><a href="#all">All</a></li>
		</ul>
	</nav>

	<div class="prose review-body">
		<div class="chips" role="group" aria-label="Filter by track">
			<button
				type="button"
				class="chip-filter"
				class:on={trackFilter === 'all'}
				aria-pressed={trackFilter === 'all'}
				onclick={() => (trackFilter = 'all')}
			>
				All
			</button>
			{#each trackOptions as t (t.value)}
				<button
					type="button"
					class="chip-filter"
					class:on={trackFilter === t.value}
					aria-pressed={trackFilter === t.value}
					onclick={() => (trackFilter = t.value)}
				>
					{t.label}
				</button>
			{/each}
		</div>

		<p class="status" role="status" aria-live="polite">{lastMessage}</p>

		<section id="today">
			<h2>Today</h2>

			{#if firstVisit}
				<p class="note">
					You have not marked anything yet, so here is a sample of {todayBatch.length} spread across
					the tracks. Marking a question schedules it to come back later.
				</p>
			{/if}

			{#if todayBatch.length > 0}
				{#each todayBatch as item (item.key)}
					<article class="card review-card">
						<p class="source"><a href={item.href}>{item.label}</a></p>
						<p class="question">{item.question}</p>
						<details class="check">
							<summary>Answer</summary>
							<div class="check-body">{item.answer}</div>
						</details>
						<div class="actions">
							<button type="button" class="mark" onclick={() => rate(item, 'again')}>Again</button>
							<button type="button" class="mark got" onclick={() => rate(item, 'got')}>Got it</button>
						</div>
					</article>
				{/each}
			{:else}
				<p class="empty">
					Nothing is due right now.
					{#if nextDue}
						The next question comes back {relativeDay(schedule[nextDue.key]?.due ?? now, now)}.
					{:else}
						Mark a question and it will come back here.
					{/if}
				</p>
			{/if}
		</section>

		<section id="coming-up">
			<h2>Coming up</h2>
			{#if dayGroups.length > 0}
				<ul class="days">
					{#each dayGroups.slice(0, 4) as d (d.day)}
						<li><span>{formatDay(d.day)}</span><span class="tabular">{d.n}</span></li>
					{/each}
				</ul>
				<p class="hint">
					{comingUp}
					{comingUp === 1 ? 'question' : 'questions'} come back over the next few days.
				</p>
			{:else}
				<p class="empty">Nothing is scheduled yet. Mark a question and it will show up here.</p>
			{/if}
		</section>

		<section id="all">
			<h2>Not yet due</h2>
			{#if notYetDue.length > 0}
				<details class="all">
					<summary>Show all {notYetDue.length}</summary>
					<ul class="notdue">
						{#each notYetDue as item (item.key)}
							<li>
								<span class="q">{item.question}</span>
								<span class="src"><a href={item.href}>{item.label}</a></span>
							</li>
						{/each}
					</ul>
				</details>
			{:else}
				<p class="empty">Everything in this view is either due or already scheduled.</p>
			{/if}
		</section>
	</div>

	<aside class="rail">
		<div class="rail-block">
			<p class="eyebrow">Schedule</p>
			<dl>
				<div><dt>Due now</dt><dd class="tabular">{dueNow}</dd></div>
				<div><dt>Coming up</dt><dd class="tabular">{comingUp}</dd></div>
				<div><dt>Marked</dt><dd class="tabular">{markedCount}</dd></div>
				<div><dt>In all</dt><dd class="tabular">{filtered.length}</dd></div>
			</dl>
		</div>
	</aside>
</div>

<style>
	.head {
		margin-bottom: 2rem;
	}
	.head h1 {
		font-size: var(--t-6);
		letter-spacing: -0.02em;
		margin: 0.5rem 0 0.8rem;
	}
	.lede {
		color: var(--ink);
		font-size: var(--t-3);
		line-height: 1.5;
		max-width: 44rem;
	}
	.to-drill {
		margin: 0.9rem 0 0;
		font-size: 0.9rem;
		color: var(--steel);
	}
	.to-drill a {
		color: var(--signal);
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-bottom: 1rem;
	}
	.chip-filter {
		font-family: var(--font-data);
		font-size: var(--t-0);
		letter-spacing: 0.02em;
		padding: 0.2rem 0.7rem;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: var(--die);
		color: var(--steel);
		cursor: pointer;
	}
	.chip-filter:hover {
		color: var(--signal);
		border-color: var(--signal);
	}
	.chip-filter.on {
		background: var(--sunken);
		border-color: var(--ink);
		color: var(--ink);
	}

	.status {
		margin: 0 0 1.2rem;
		min-height: 1.1em;
		font-family: var(--font-data);
		font-size: var(--t-0);
		color: var(--steel);
	}

	section h2 {
		font-size: var(--t-4);
		margin-top: 0;
	}
	.note,
	.hint {
		color: var(--steel);
		font-size: var(--t-1);
		line-height: 1.5;
	}
	.empty {
		color: var(--steel);
	}

	.review-card {
		padding: 0.9rem 1rem 1rem;
		margin: 0.9rem 0;
	}
	.review-card .source {
		margin: 0 0 0.4rem;
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.04em;
		color: var(--steel);
	}
	.review-card .source a {
		color: var(--steel);
	}
	.review-card .source a:hover {
		color: var(--signal);
	}
	.review-card .question {
		margin: 0 0 0.2rem;
		font-family: var(--font-display);
		font-size: var(--t-2);
		font-weight: 600;
		line-height: 1.35;
		color: var(--ink);
	}
	.review-card :global(.check) {
		margin: 0.7rem 0 0;
	}
	.actions {
		display: flex;
		gap: 0.6rem;
		margin-top: 0.8rem;
	}
	.mark {
		font: inherit;
		font-family: var(--font-data);
		font-size: var(--t-0);
		padding: 0.4rem 0.9rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		cursor: pointer;
	}
	.mark:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.mark.got {
		border-color: var(--signal);
		color: var(--signal);
		font-weight: 600;
	}

	.days {
		list-style: none;
		margin: 0.6rem 0 0;
		padding: 0;
		display: grid;
		gap: 0.3rem;
		max-width: 22rem;
	}
	.days li {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		font-size: var(--t-0);
		color: var(--steel);
	}
	.days li span:last-child {
		color: var(--ink);
	}

	.all {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		overflow: hidden;
	}
	.all > summary {
		cursor: pointer;
		padding: 0.7rem 0.9rem;
		font-family: var(--font-data);
		font-size: var(--t-0);
		color: var(--steel);
	}
	.all > summary:hover {
		color: var(--signal);
	}
	.notdue {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--hairline);
	}
	.notdue li {
		display: grid;
		gap: 0.15rem;
		padding: 0.55rem 0.9rem;
		border-top: 1px solid var(--hairline);
	}
	.notdue li:first-child {
		border-top: 0;
	}
	.notdue .q {
		font-size: var(--t-0);
		line-height: 1.4;
		color: var(--ink);
	}
	.notdue .src {
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--steel);
	}
	.notdue .src a {
		color: var(--steel);
	}
	.notdue .src a:hover {
		color: var(--signal);
	}

	.rail-block {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1rem;
	}
	.rail-block .eyebrow {
		display: block;
		margin-bottom: 0.55rem;
	}
	.rail-block dl {
		margin: 0;
		display: grid;
		gap: 0.45rem;
	}
	.rail-block dl > div {
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
		font-size: 0.85rem;
	}
	.rail-block dt {
		color: var(--steel);
	}
	.rail-block dd {
		margin: 0;
		color: var(--ink);
	}
</style>
