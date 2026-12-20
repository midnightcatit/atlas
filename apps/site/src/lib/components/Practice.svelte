<script lang="ts">
	import { redactGatedLinks } from '$lib/gated';
	import { mark } from '$lib/review';
	import { session } from '$lib/session.svelte';
	import PracticeHub from '$lib/components/PracticeHub.svelte';
	import { FIGURES } from '$lib/components/figures';
	import { prefersReducedMotion } from '$lib/components/interactive/motion';
	import {
		answerQuiz,
		current,
		finish,
		gradeCheck,
		missesSession,
		next,
		revealCheck,
		score,
		start,
		type PracticeItem,
		type PracticeState,
	} from '$lib/practice';

	/**
	 * The guided practice drill. A session picks a scope and a length, then asks
	 * one item at a time: a quiz is answered by option, a self-check is revealed
	 * and graded by the reader. Every answer is marked, explained, and continued,
	 * with a running score and streak, and a summary at the end that can start a
	 * session over just the misses.
	 *
	 * The session logic lives in $lib/practice as pure functions; this component
	 * draws its state and dispatches the moves. It is keyboard first: 1 to 4 answer
	 * a quiz, Enter reveals a self-check or continues once graded, Escape ends the
	 * session with the score so far, and h opens the hint. Focus lands on the
	 * question at each item and on Continue after an answer, and a polite live
	 * region reads the verdict and the score.
	 */
	let { items, ready }: { items: PracticeItem[]; ready: boolean } = $props();

	const LENGTHS = [5, 10, 20];

	let mode = $state<'setup' | 'run'>('setup');
	let scope = $state('all');
	let length = $state(10);
	let drill = $state<PracticeState | null>(null);
	let announcement = $state('');
	let hintOpen = $state(false);

	let questionEl = $state<HTMLElement | null>(null);
	let continueEl = $state<HTMLButtonElement | null>(null);
	let hintCloseEl = $state<HTMLButtonElement | null>(null);
	let hintPanelEl = $state<HTMLDivElement | null>(null);
	let restoreFocus: HTMLElement | null = null;

	// Reduced motion is read once per render; the progress bar keeps its width
	// change silent under it.
	const reduce = prefersReducedMotion();

	const trackOptions = $derived.by(() => {
		const seen = new Map<string, { label: string; count: number }>();
		for (const item of items) {
			const entry = seen.get(item.track);
			if (entry) entry.count += 1;
			else seen.set(item.track, { label: item.trackLabel, count: 1 });
		}
		return [...seen.entries()].map(([value, { label, count }]) => ({ value, label, count }));
	});

	const pool = $derived(scope === 'all' ? items : items.filter((item) => item.track === scope));
	const item = $derived(drill ? current(drill) : null);
	const tally = $derived(drill ? score(drill) : { correct: 0, answered: 0, total: 0 });
	const progress = $derived(
		tally.total > 0 ? Math.round((tally.answered / tally.total) * 100) : 0,
	);

	const scopeLabel = $derived(
		scope === 'all' ? 'everything' : (trackOptions.find((t) => t.value === scope)?.label ?? 'this'),
	);
	// The hint's in-a-hurry read as ordered segments, so a figure inside it draws
	// its component in the modal the same way the module and design pages draw one.
	const hintSegments = $derived(item ? item.hint : []);

	function begin(runItems: PracticeItem[] = pool, runLength: number = length) {
		if (runItems.length === 0) return;
		drill = start(runItems, runLength);
		mode = 'run';
		announcement = `Session started. ${drill.queue.length} ${
			drill.queue.length === 1 ? 'item' : 'items'
		}, ${scopeLabel}.`;
	}

	function restart() {
		mode = 'setup';
		drill = null;
		hintOpen = false;
		announcement = '';
	}

	function say(verdict: string) {
		const s = drill ? score(drill) : { correct: 0, answered: 0, total: 0 };
		announcement = `${verdict} ${s.correct} of ${s.total} right.`;
	}

	/**
	 * Record a graded item in the shared Leitner schedule, the same one the review
	 * page reads. A right answer advances the item's box ('got'); a miss resets it
	 * to due tomorrow ('again'). The reducer stays pure; the schedule is written
	 * here, at the one point an item is graded.
	 */
	function record(result: PracticeItem | null, correct: boolean) {
		if (!result) return;
		mark(result.key, correct ? 'got' : 'again');
	}

	function doAnswer(choice: number) {
		if (!drill) return;
		const answeredItem = item;
		const before = drill;
		drill = answerQuiz(drill, choice);
		if (drill === before) return;
		record(answeredItem, drill.lastCorrect);
		say(drill.lastCorrect ? 'Correct.' : 'Not quite.');
	}

	function doReveal() {
		if (!drill) return;
		drill = revealCheck(drill);
		announcement = 'Answer shown. Say whether you had it, or missed it.';
	}

	function doGrade(correct: boolean) {
		if (!drill) return;
		const answeredItem = item;
		drill = gradeCheck(drill, correct);
		record(answeredItem, correct);
		say(correct ? 'Marked as had it.' : 'Marked as missed.');
	}

	function doNext() {
		if (!drill) return;
		drill = next(drill);
		if (drill.phase === 'done') {
			const s = score(drill);
			announcement = `Session done. ${s.correct} of ${s.total} right, best streak ${drill.best}.`;
		}
	}

	function endNow() {
		if (!drill || drill.phase === 'done') return;
		drill = finish(drill);
		const s = score(drill);
		announcement = `Session ended. ${s.correct} of ${s.answered} answered, right.`;
	}

	function startMisses() {
		if (!drill || drill.misses.length === 0) return;
		const missed = missesSession(drill);
		drill = missed;
		mode = 'run';
		announcement = `Practising the misses. ${missed.queue.length} to go.`;
	}

	function openHint() {
		restoreFocus = (document.activeElement as HTMLElement | null) ?? null;
		hintOpen = true;
	}

	function closeHint() {
		hintOpen = false;
		restoreFocus?.focus?.();
		restoreFocus = null;
	}

	// Focus the question at each item, and Continue once an item is graded. The
	// effect reads only the cursor and the phase, so opening the hint never pulls
	// focus away from the dialog.
	$effect(() => {
		if (mode !== 'run' || !drill) return;
		const phase = drill.phase;
		// Track the cursor so the question is refocused on every item.
		void drill.cursor;
		if (phase === 'asking') queueMicrotask(() => questionEl?.focus());
		else if (phase === 'graded') queueMicrotask(() => continueEl?.focus());
	});

	// Move focus into the hint dialog once it opens.
	$effect(() => {
		if (hintOpen) queueMicrotask(() => hintCloseEl?.focus());
	});

	function isField(el: EventTarget | null): boolean {
		const tag = (el as HTMLElement | null)?.tagName;
		const editable = (el as HTMLElement | null)?.isContentEditable;
		return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!editable;
	}

	function trapTab(event: KeyboardEvent) {
		if (!hintPanelEl) return;
		// The hint can hold a figure, and a figure can carry its own controls (a
		// slider, a select), so the cycle covers the form controls too, not just
		// links and buttons.
		const focusable = [
			...hintPanelEl.querySelectorAll<HTMLElement>(
				'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
			),
		];
		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		if (!first || !last) return;
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}

	function onKey(event: KeyboardEvent) {
		if (isField(event.target)) return;

		if (hintOpen) {
			if (event.key === 'Escape') {
				event.preventDefault();
				closeHint();
			} else if (event.key === 'Tab') {
				trapTab(event);
			}
			return;
		}

		if (mode !== 'run' || !drill) return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;

		if (event.key === 'Escape') {
			event.preventDefault();
			endNow();
			return;
		}
		if (event.key === 'h' || event.key === 'H') {
			event.preventDefault();
			openHint();
			return;
		}

		const onButton = (event.target as HTMLElement | null)?.closest?.('button') != null;

		if (drill.phase === 'asking' && item) {
			if (item.kind === 'quiz') {
				const n = Number(event.key);
				if (Number.isInteger(n) && n >= 1 && n <= item.options.length) {
					event.preventDefault();
					doAnswer(n - 1);
				}
				return;
			}
			if (item.kind === 'check') {
				if (!drill.revealed) {
					if (!onButton && (event.key === 'Enter' || event.key === ' ')) {
						event.preventDefault();
						doReveal();
					}
					return;
				}
				if (event.key === '1') {
					event.preventDefault();
					doGrade(true);
				} else if (event.key === '2') {
					event.preventDefault();
					doGrade(false);
				}
				return;
			}
		}

		if (drill.phase === 'graded' && !onButton && event.key === 'Enter') {
			event.preventDefault();
			doNext();
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<svelte:head>
	<title>Practice · metal to market</title>
	<meta
		name="description"
		content="A guided drill over the site's quizzes and self-checks: a scope, a length, one item at a time, with hints and a score."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Practice</p>
	<h1>Drill it</h1>
	<p class="lede">
		A live set drawn from the quizzes and self-checks across the site. Pick a scope and a length,
		answer one at a time, and watch the score. A hint opens the source's in-a-hurry read when you
		want context, never the answer.
	</p>
</header>

{#if mode === 'setup'}
	<PracticeHub drillCount={items.length} />
	<section class="setup" id="drill" aria-label="Start a drill">
		<div class="field">
			<p class="label" id="scope-label">Scope</p>
			<div class="chips" role="group" aria-labelledby="scope-label">
				<button
					type="button"
					class="chip-filter"
					class:on={scope === 'all'}
					aria-pressed={scope === 'all'}
					onclick={() => (scope = 'all')}
				>
					Everything
					<span class="chip-n tabular">{items.length}</span>
				</button>
				{#each trackOptions as t (t.value)}
					<button
						type="button"
						class="chip-filter"
						class:on={scope === t.value}
						aria-pressed={scope === t.value}
						onclick={() => (scope = t.value)}
					>
						{t.label}
						<span class="chip-n tabular">{t.count}</span>
					</button>
				{/each}
			</div>
		</div>

		<div class="field">
			<p class="label" id="length-label">How many</p>
			<div class="chips" role="group" aria-labelledby="length-label">
				{#each LENGTHS as n (n)}
					<button
						type="button"
						class="chip-filter"
						class:on={length === n}
						aria-pressed={length === n}
						onclick={() => (length = n)}
					>
						{n}
					</button>
				{/each}
			</div>
		</div>

		<div class="start-row">
			<button
				type="button"
				class="start"
				onclick={() => begin()}
				disabled={!ready || pool.length === 0}
			>
				Start {length} {length === 1 ? 'item' : 'items'}
			</button>
			<p class="hint-note">
				{#if !ready}
					Gathering the questions from across the site.
				{:else if pool.length === 0}
					Nothing to practise in this scope yet.
				{:else}
					<span class="tabular">{pool.length}</span>
					{pool.length === 1 ? 'item' : 'items'} in {scopeLabel}.
					{#if pool.length < length}
						The set wraps, so you answer each a few times.
					{/if}
				{/if}
			</p>
		</div>
	</section>
{:else if drill}
	<div class="run" class:reduce>
		<div class="bar-row">
			<p class="progress">
				<span class="tabular"
					>{Math.min(drill.answered + (drill.phase === 'graded' ? 0 : 1), tally.total)}</span
				>
				of <span class="tabular">{tally.total}</span>
				{#if drill.phase !== 'done'}
					· <span class="track-label">{scopeLabel}</span>
				{/if}
			</p>
			<p class="score" aria-hidden="true">
				<span class="ok tabular">{tally.correct}</span> right · streak
				<span class="tabular">{drill.streak}</span>
			</p>
			<button type="button" class="end" onclick={endNow} hidden={drill.phase === 'done'}>End</button>
		</div>
		<div class="track" aria-hidden="true">
			<div class="track-fill" style={`width: ${progress}%`}></div>
		</div>

		{#if drill.phase === 'done'}
			<section class="summary" aria-label="Session summary">
				<p class="done-eyebrow">Session done</p>
				<h2>
					{tally.correct} of {tally.total} right
				</h2>
				<p class="summary-line">
					Best streak <span class="tabular">{drill.best}</span>. {drill.misses.length === 0
						? 'A clean run.'
						: `${drill.misses.length} to come back to.`}
				</p>

				{#if drill.misses.length > 0}
					<div class="misses">
						<p class="label">Misses</p>
						<ul>
							{#each drill.misses as m (m.key)}
								<li>
									<span class="miss-q">{m.question}</span>
									<a class="miss-src" href={m.href}>{m.label}</a>
								</li>
							{/each}
						</ul>
					</div>
					<div class="summary-actions">
						<button type="button" class="start" onclick={startMisses}>
							Practise the misses ({drill.misses.length})
						</button>
						<button type="button" class="ghost" onclick={restart}>Change scope</button>
					</div>
				{:else}
					<div class="summary-actions">
						<button type="button" class="start" onclick={() => begin()}>Run another</button>
						<button type="button" class="ghost" onclick={restart}>Change scope</button>
					</div>
				{/if}
			</section>
		{:else if item}
			<article class="item">
				<div class="item-head">
					<p class="source">
						<a href={item.href}>{item.label}</a>
					</p>
					<button type="button" class="hint-btn" onclick={openHint}>
						Hint <kbd aria-hidden="true">h</kbd>
					</button>
				</div>

				<div class="question" tabindex="-1" bind:this={questionEl}>
					<p class="q-text">{item.question}</p>
				</div>

				{#if item.kind === 'quiz'}
					<ul class="options">
						{#each item.options as option, i (i)}
							{@const answered = drill.phase === 'graded'}
							{@const isCorrect = i === item.correct}
							{@const isChosen = drill.chosen === i}
							<li
								class="option"
								class:is-correct={answered && isCorrect}
								class:is-wrong={answered && isChosen && !isCorrect}
							>
								<button type="button" disabled={answered} onclick={() => doAnswer(i)}>
									<span class="key tabular" aria-hidden="true">{i + 1}</span>
									<span class="opt-text">{@html redactGatedLinks(option, session)}</span>
									{#if answered && isCorrect}
										<span class="mark correct" aria-hidden="true">✓</span>
									{:else if answered && isChosen}
										<span class="mark wrong" aria-hidden="true">✕</span>
									{/if}
								</button>
							</li>
						{/each}
					</ul>
				{:else}
					<div class="check">
						{#if drill.revealed}
							<div class="answer" tabindex="-1">
								<p class="answer-label">Answer</p>
								<p class="answer-text">{item.answer}</p>
							</div>
							<div class="grade">
								<button type="button" class="had" onclick={() => doGrade(true)}>
									<span class="key tabular" aria-hidden="true">1</span> I had it
								</button>
								<button type="button" class="missed" onclick={() => doGrade(false)}>
									<span class="key tabular" aria-hidden="true">2</span> I missed it
								</button>
							</div>
						{:else}
							<button type="button" class="reveal" onclick={doReveal}>
								Reveal the answer
								<kbd aria-hidden="true">Enter</kbd>
							</button>
						{/if}
					</div>
				{/if}

				{#if drill.phase === 'graded'}
					<div class="verdict" class:ok={drill.lastCorrect} class:no={!drill.lastCorrect}>
						<p class="verdict-mark">{drill.lastCorrect ? 'Correct' : 'Not quite'}</p>
						{#if item.kind === 'quiz' && item.explain}
							<p class="explain">{@html redactGatedLinks(item.explain, session)}</p>
						{/if}
					</div>
					<div class="continue-row">
						<button type="button" class="continue" bind:this={continueEl} onclick={doNext}>
							{drill.answered >= tally.total ? 'See the summary' : 'Continue'}
							<kbd aria-hidden="true">Enter</kbd>
						</button>
					</div>
				{/if}
			</article>
		{/if}

		<p class="sr-only" role="status" aria-live="polite">{announcement}</p>
	</div>
{/if}

{#if hintOpen && item}
	<div class="backdrop" role="dialog" aria-modal="true" aria-labelledby="hint-title">
		<button type="button" class="scrim" aria-label="Close the hint" onclick={closeHint} tabindex="-1"
		></button>
		<div class="hint-panel" bind:this={hintPanelEl}>
			<div class="hint-top">
				<p class="hint-eyebrow">In a hurry</p>
				<button type="button" class="hint-close" bind:this={hintCloseEl} onclick={closeHint}>
					Close
				</button>
			</div>
			<h2 id="hint-title">{item.label}</h2>
			{#if hintSegments.length}
				<div class="hint-body">
					{#each hintSegments as seg, i (i)}
						{#if seg.kind === 'html'}
							{@html redactGatedLinks(seg.html, session)}
						{:else}
							{@const Fig = FIGURES[seg.slug]}
							{#if Fig}
								<div class="hint-figure"><Fig /></div>
							{/if}
						{/if}
					{/each}
				</div>
			{:else}
				<p class="hint-empty">
					This source has no in-a-hurry read yet. Open it to read the context around the
					question.
				</p>
			{/if}
			<a class="hint-link" href={item.href}>Open {item.label.split(' · ')[1] ?? 'the source'}</a>
		</div>
	</div>
{/if}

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

	.setup {
		max-width: 46rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1.2rem 1.3rem 1.4rem;
		display: grid;
		gap: 1.3rem;
	}
	.field .label {
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--steel);
		margin: 0 0 0.6rem;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.chip-filter {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-family: var(--font-data);
		font-size: var(--t-0);
		letter-spacing: 0.02em;
		padding: 0.25rem 0.75rem;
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
	.chip-n {
		font-size: 0.72rem;
		color: var(--steel);
	}
	.start-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.9rem;
	}
	.start,
	.continue {
		font: inherit;
		font-family: var(--font-data);
		font-size: var(--t-0);
		font-weight: 600;
		padding: 0.5rem 1.1rem;
		border: 1px solid var(--signal);
		border-radius: var(--radius);
		background: var(--signal);
		color: var(--die);
		cursor: pointer;
	}
	.start:hover,
	.continue:hover {
		filter: brightness(1.06);
	}
	.start:disabled {
		border-color: var(--hairline-strong);
		background: var(--sunken);
		color: var(--steel);
		cursor: not-allowed;
	}
	.hint-note {
		margin: 0;
		font-size: 0.85rem;
		color: var(--steel);
	}

	.run {
		max-width: 46rem;
	}
	.bar-row {
		display: flex;
		align-items: baseline;
		gap: 1rem;
	}
	.progress {
		margin: 0;
		font-family: var(--font-data);
		font-size: 0.76rem;
		color: var(--steel);
	}
	.track-label {
		color: var(--ink);
	}
	.score {
		margin: 0 0 0 auto;
		font-family: var(--font-data);
		font-size: 0.76rem;
		color: var(--steel);
	}
	.score .ok {
		color: var(--chart-4);
	}
	.end {
		font: inherit;
		font-family: var(--font-data);
		font-size: 0.72rem;
		padding: 0.15rem 0.6rem;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: var(--die);
		color: var(--steel);
		cursor: pointer;
	}
	.end:hover {
		color: var(--copper);
		border-color: var(--copper);
	}
	.track {
		margin: 0.6rem 0 1.6rem;
		height: 4px;
		border-radius: 999px;
		background: var(--sunken);
		overflow: hidden;
	}
	.track-fill {
		height: 100%;
		background: var(--signal);
		transition: width var(--dur-2) var(--ease-out);
	}
	.run.reduce .track-fill {
		transition: none;
	}

	.item {
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--signal);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1.1rem 1.2rem 1.3rem;
	}
	.item-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}
	.source {
		margin: 0;
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.04em;
		color: var(--steel);
	}
	.source a {
		color: var(--steel);
	}
	.hint-btn {
		font: inherit;
		font-family: var(--font-data);
		font-size: 0.72rem;
		padding: 0.25rem 0.6rem;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: var(--die);
		color: var(--steel);
		cursor: pointer;
		white-space: nowrap;
	}
	.hint-btn:hover {
		color: var(--signal);
		border-color: var(--signal);
	}
	.question {
		margin: 0.8rem 0 0;
		outline: none;
	}
	.question:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 4px;
		border-radius: 4px;
	}
	.q-text {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--t-3);
		font-weight: 600;
		line-height: 1.4;
		color: var(--ink);
	}

	.options {
		list-style: none;
		margin: 1rem 0 0;
		padding: 0;
		display: grid;
		gap: 0.4rem;
	}
	.option button {
		display: grid;
		grid-template-columns: 1.4rem 1fr auto;
		align-items: baseline;
		gap: 0.6rem;
		width: 100%;
		text-align: left;
		font: inherit;
		font-size: 0.95rem;
		line-height: 1.5;
		padding: 0.55rem 0.7rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		cursor: pointer;
	}
	.option button:hover:not(:disabled) {
		border-color: var(--hairline-strong);
	}
	.option button:disabled {
		cursor: default;
	}
	.key,
	.reveal kbd,
	.continue kbd,
	.hint-btn kbd {
		font-family: var(--font-data);
		font-size: 0.68rem;
		color: var(--steel);
		border: 1px solid var(--hairline);
		border-radius: 4px;
		padding: 0 0.28rem;
		justify-self: start;
	}
	.option.is-correct button {
		border-color: var(--signal);
		background: var(--wash);
	}
	.option.is-wrong button {
		border-color: var(--copper);
	}
	.mark {
		font-family: var(--font-data);
		font-size: 0.85rem;
	}
	.mark.correct {
		color: var(--signal);
	}
	.mark.wrong {
		color: var(--copper);
	}

	.check {
		margin-top: 1rem;
	}
	.reveal {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		font: inherit;
		font-family: var(--font-data);
		font-size: var(--t-0);
		padding: 0.45rem 0.9rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		cursor: pointer;
	}
	.reveal:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.answer {
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		padding: 0.7rem 0.85rem;
	}
	.answer-label {
		margin: 0 0 0.3rem;
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.answer-text {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.6;
		color: var(--ink);
	}
	.grade {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin-top: 0.9rem;
	}
	.grade button {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		font: inherit;
		font-family: var(--font-data);
		font-size: var(--t-0);
		padding: 0.45rem 0.9rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		cursor: pointer;
	}
	.grade .had:hover {
		border-color: var(--chart-4);
		color: var(--chart-4);
	}
	.grade .missed:hover {
		border-color: var(--copper);
		color: var(--copper);
	}
	.grade .key {
		border: 0;
		padding: 0;
	}

	.verdict {
		margin-top: 1.1rem;
		padding-top: 0.9rem;
		border-top: 1px solid var(--hairline);
	}
	.verdict-mark {
		margin: 0 0 0.3rem;
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.verdict.ok .verdict-mark {
		color: var(--chart-4);
	}
	.verdict.no .verdict-mark {
		color: var(--copper);
	}
	.explain {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.6;
		color: var(--steel);
	}
	.continue-row {
		margin-top: 1rem;
	}
	.continue {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}
	.continue kbd {
		color: color-mix(in oklab, var(--die) 70%, var(--signal));
		border-color: color-mix(in oklab, var(--die) 60%, var(--signal));
	}

	.summary {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1.4rem 1.5rem 1.6rem;
	}
	.done-eyebrow {
		margin: 0;
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--signal);
	}
	.summary h2 {
		font-size: var(--t-4);
		margin: 0.5rem 0 0.5rem;
	}
	.summary-line {
		margin: 0 0 1.1rem;
		color: var(--steel);
	}
	.misses {
		border-top: 1px solid var(--hairline);
		padding-top: 1rem;
	}
	.misses .label {
		margin: 0 0 0.6rem;
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.misses ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.55rem;
	}
	.misses li {
		display: grid;
		gap: 0.15rem;
	}
	.miss-q {
		font-size: 0.9rem;
		line-height: 1.4;
		color: var(--ink);
	}
	.miss-src {
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--steel);
	}
	.miss-src:hover {
		color: var(--signal);
	}
	.summary-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.7rem;
		margin-top: 1.3rem;
	}
	.ghost {
		font: inherit;
		font-family: var(--font-data);
		font-size: var(--t-0);
		padding: 0.5rem 1rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--steel);
		cursor: pointer;
	}
	.ghost:hover {
		color: var(--ink);
		border-color: var(--ink);
	}

	button:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 2px;
	}

	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
	}
	.scrim {
		position: absolute;
		inset: 0;
		border: 0;
		padding: 0;
		background: color-mix(in oklab, var(--ink) 45%, transparent);
		cursor: default;
	}
	.hint-panel {
		position: relative;
		z-index: 1;
		width: 100%;
		max-width: 40rem;
		max-height: 84vh;
		overflow: auto;
		background: var(--die);
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--signal);
		border-radius: var(--radius-lg);
		padding: 1.1rem 1.3rem 1.3rem;
		box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
		animation: pop-in var(--dur-1) var(--ease-standard) both;
	}
	.hint-top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}
	.hint-eyebrow {
		margin: 0;
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--signal);
	}
	.hint-close {
		font: inherit;
		font-family: var(--font-data);
		font-size: 0.78rem;
		padding: 0.25rem 0.6rem;
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		background: none;
		color: var(--steel);
		cursor: pointer;
	}
	.hint-close:hover {
		color: var(--signal);
		border-color: var(--signal);
	}
	.hint-panel h2 {
		font-size: var(--t-3);
		margin: 0.6rem 0 0.7rem;
	}
	.hint-body {
		font-size: 0.95rem;
		line-height: 1.65;
		color: var(--ink);
	}
	.hint-figure {
		margin: 1rem 0 0.4rem;
	}
	.hint-figure :global(figure) {
		margin: 0;
	}
	.hint-empty {
		margin: 0;
		color: var(--steel);
		line-height: 1.6;
	}
	.hint-link {
		display: inline-block;
		margin-top: 1rem;
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--steel);
	}
	.hint-link:hover {
		color: var(--signal);
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}
</style>
