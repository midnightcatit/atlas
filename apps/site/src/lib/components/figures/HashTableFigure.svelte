<script lang="ts">
	/**
	 * A hash table as buckets and chains. On the left a key goes through the hash
	 * function to an index; on the right the bucket array holds the entries, and a
	 * bucket with two keys has grown a short chain. The keys and indices are
	 * illustrative, not the output of a particular hash.
	 */
	const buckets = [
		{ i: 0, keys: ['fox'] },
		{ i: 1, keys: ['owl', 'cat'] },
		{ i: 2, keys: [] },
		{ i: 3, keys: ['dog'] },
		{ i: 4, keys: ['bee'] },
		{ i: 5, keys: [] },
		{ i: 6, keys: ['ant'] },
		{ i: 7, keys: [] },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Hash the key, then go straight to the slot</h3>
		<p class="lede">The hash function turns a key into a bucket index, so a lookup never scans. Two keys in one bucket form a short chain.</p>
	</div>
	<svg
		viewBox="0 0 660 300"
		role="img"
		aria-label="A key is hashed to a bucket index, and the bucket array holds the entries with a short chain where two keys collide"
	>
		<text class="lbl" x="30" y="40">key</text>
		<rect class="keybox" x="30" y="52" width="96" height="30" rx="5" />
		<text class="mono" x="78" y="72" text-anchor="middle">"owl"</text>
		<line class="arrow" x1="132" y1="67" x2="206" y2="67" marker-end="url(#m2m-arrow-hash)" />

		<rect class="hashbox" x="212" y="42" width="120" height="50" rx="7" />
		<text class="mono sm" x="272" y="63" text-anchor="middle">hash(key)</text>
		<text class="mono sm" x="272" y="81" text-anchor="middle">% 8</text>
		<line class="arrow" x1="338" y1="67" x2="412" y2="67" marker-end="url(#m2m-arrow-hash)" />
		<text class="lbl" x="342" y="56">index 1</text>

		<text class="lbl" x="470" y="40">buckets</text>
		{#each buckets as b (b.i)}
			<rect class="bcell" x="420" y={52 + b.i * 28} width="46" height="24" rx="4" />
			<text class="mono xs" x="443" y={68 + b.i * 28} text-anchor="middle">{b.i}</text>
			{#if b.keys.length}
				<rect
					class="entry"
					class:collides={b.keys.length > 1}
					x="472"
					y={52 + b.i * 28}
					width="150"
					height="24"
					rx="4"
				/>
				<text class="mono xs" x="547" y={68 + b.i * 28} text-anchor="middle">{b.keys.join(' → ')}</text>
			{/if}
		{/each}
		<line class="focus" x1="420" y1="85" x2="466" y2="85" />

		<defs>
			<marker id="m2m-arrow-hash" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--copper)" />
			</marker>
		</defs>
	</svg>
	<figcaption>
		Bucket 1 holds two keys, so a lookup there compares both before it finds the match. That is why the load factor matters: keep the chains short and the average lookup stays close to one step, let them grow and the table collapses into a list.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1.1rem 0.7rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 44rem;
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.lbl {
		font-family: var(--font-data);
		font-size: 9.5px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		fill: var(--steel);
	}
	.mono {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.mono.sm {
		font-size: 10.5px;
	}
	.mono.xs {
		font-size: 10px;
	}
	.keybox {
		fill: color-mix(in oklab, var(--signal) 12%, var(--die));
		stroke: var(--signal);
		stroke-width: 1.3;
	}
	.hashbox {
		fill: color-mix(in oklab, var(--clock) 12%, var(--die));
		stroke: var(--clock);
		stroke-width: 1.3;
	}
	.arrow {
		stroke: var(--copper);
		stroke-width: 1.6;
	}
	.bcell {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.1;
	}
	.entry {
		fill: color-mix(in oklab, var(--chart-1) 12%, var(--die));
		stroke: var(--chart-1);
		stroke-width: 1.1;
	}
	.entry.collides {
		fill: color-mix(in oklab, var(--copper) 16%, var(--die));
		stroke: var(--copper);
	}
	.focus {
		stroke: var(--copper);
		stroke-width: 2.4;
	}
</style>
