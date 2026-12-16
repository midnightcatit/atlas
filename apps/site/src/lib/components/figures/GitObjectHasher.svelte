<script lang="ts">
	import { browser } from '$app/environment';

	/**
	 * A Git blob, hashed the way Git hashes it. The content is wrapped in a
	 * `blob <size>` header and a null byte, and the SHA-1 of that is the object's
	 * name. Because the name is the hash of the contents, the same bytes always get
	 * the same name, and changing one byte changes everything above it.
	 *
	 * The hashes are computed with the browser's SHA-1, and the presets carry the
	 * values the lab pins from the Git book, so the figure can be checked against it.
	 */
	const KNOWN: Record<string, string> = {
		'': 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391',
		'what is up, doc?': 'bd9dbf5aae1a3862dd1526723246b20206e5fc37',
		'test content\n': 'd670460b4b4aece5915caf5c68d12f560a9fe3e4',
		'version 1\n': '83baae61804e65cc73a7201a7252750c76066a30',
	};
	const PRESETS = ['what is up, doc?', 'test content\n', 'version 1\n', ''];

	let content = $state('what is up, doc?');
	let hash = $state('');
	let seq = 0;

	const encoder = new TextEncoder();

	function storeBytes(text: string): Uint8Array {
		const body = encoder.encode(text);
		const header = encoder.encode(`blob ${body.length}\0`);
		const out = new Uint8Array(header.length + body.length);
		out.set(header, 0);
		out.set(body, header.length);
		return out;
	}

	function toHex(buf: ArrayBuffer): string {
		return Array.from(new Uint8Array(buf))
			.map((b) => b.toString(16).padStart(2, '0'))
			.join('');
	}

	const body = $derived(encoder.encode(content));
	const header = $derived(`blob ${body.length}`);
	const expected = $derived(KNOWN[content]);

	$effect(() => {
		const bytes = storeBytes(content);
		const mine = ++seq;
		if (!browser || !globalThis.crypto?.subtle) return;
		globalThis.crypto.subtle
			.digest('SHA-1', bytes.buffer as ArrayBuffer)
			.then((buf) => {
				if (mine === seq) hash = toHex(buf);
			})
			.catch(() => {
				if (mine === seq) hash = '';
			});
	});

	function reset() {
		content = 'what is up, doc?';
	}
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Hash a blob the way Git does</h3>
		<p class="lede">
			The object's name is the SHA-1 of its contents with a small header in front. Change one byte
			and the whole name changes, which is what makes the store tamper-evident.
		</p>
	</div>

	<div class="presets" role="group" aria-label="Example contents">
		{#each PRESETS as p (p)}
			<button type="button" class:on={p === content} onclick={() => (content = p)}>
				{p === '' ? '(empty)' : p === 'test content\n' ? 'test content\\n' : p}
			</button>
		{/each}
	</div>

	<label class="field">
		<span>content</span>
		<input type="text" bind:value={content} spellcheck="false" autocomplete="off" />
	</label>

	<p class="store tabular">
		<span class="hdr">{header}</span><span class="nul">␀</span>{content}
	</p>

	<p class="out" aria-live="polite">
		<span class="lbl">sha-1</span>
		<span class="hex tabular">{hash || '…'}</span>
	</p>

	{#if expected}
		<p class="known" aria-live="polite">
			git says <span class="tabular">{expected}</span>
			{#if hash}
				<span class:match={hash === expected} class:mismatch={hash !== expected}>
					{hash === expected ? 'match' : 'differs'}
				</span>
			{/if}
		</p>
	{/if}

	<div class="controls">
		<button type="button" onclick={reset}>Reset</button>
	</div>

	<figcaption>
		A commit names its tree and its parents the same way, so changing any file changes the hash of
		everything above it. That chain of hashes is why the history cannot be edited quietly.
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
	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-bottom: 0.8rem;
	}
	.presets button,
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.75rem;
		font: inherit;
		font-size: 0.78rem;
		font-family: var(--font-data);
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.presets button:hover,
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.presets button.on {
		border-color: var(--signal);
		color: var(--signal);
		background: var(--wash);
	}
	.field {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		margin-bottom: 0.7rem;
	}
	.field span {
		font-family: var(--font-data);
		font-size: var(--t--1);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.field input {
		flex: 1;
		min-width: 0;
		font-family: var(--font-data);
		font-size: 0.9rem;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.4rem 0.55rem;
	}
	.store {
		margin: 0 0 0.7rem;
		padding: 0.5rem 0.7rem;
		font-size: 0.85rem;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		overflow-x: auto;
		white-space: pre-wrap;
		word-break: break-all;
	}
	.store .hdr {
		color: var(--copper);
	}
	.store .nul {
		color: var(--hairline-strong);
	}
	.out {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		flex-wrap: wrap;
		margin: 0;
	}
	.lbl {
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.hex {
		font-size: 0.95rem;
		color: var(--signal);
		word-break: break-all;
	}
	.known {
		margin: 0.5rem 0 0;
		font-size: 0.8rem;
		color: var(--steel);
		word-break: break-all;
	}
	.known .match {
		color: var(--chart-4);
		margin-left: 0.5rem;
	}
	.known .mismatch {
		color: var(--copper);
		margin-left: 0.5rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
		margin-top: 0.8rem;
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
