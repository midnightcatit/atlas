<script lang="ts">
	/**
	 * The address split that every cache lookup is built on. A 32-bit address is cut
	 * into tag, index, and offset. The offset picks the byte inside the line, the
	 * index picks the set, and the tag is what the cache compares to confirm the
	 * right block is present. Change the cache size, the line size, or the
	 * associativity and watch the three fields move.
	 */
	const SIZES = [1024, 2048, 4096, 8192];
	const LINES = [32, 64];
	const WAYS = [1, 2, 4, 8];

	let size = $state(4096);
	let line = $state(64);
	let ways = $state(1);
	let addrText = $state('0x2340');

	const bits = (n: number) => Math.round(Math.log2(n));

	const geom = $derived.by(() => {
		const offsetBits = bits(line);
		const sets = Math.max(1, Math.floor(size / (line * ways)));
		const indexBits = bits(sets);
		const tagBits = Math.max(0, 32 - indexBits - offsetBits);
		return { offsetBits, sets, indexBits, tagBits };
	});

	const addr = $derived.by(() => {
		const raw = addrText.trim().toLowerCase();
		const n = raw.startsWith('0x') ? Number.parseInt(raw.slice(2), 16) : Number.parseInt(raw, 10);
		return Number.isFinite(n) ? n >>> 0 : 0;
	});

	const map = $derived.by(() => {
		const { offsetBits, sets, indexBits } = geom;
		const block = Math.floor(addr / line);
		const offset = addr % line;
		const set = block % sets;
		const tag = Math.floor(block / sets);
		const mask = sets - 1;
		return {
			block,
			offset,
			set,
			tag,
			index: indexBits > 0 ? (block & mask) >>> 0 : 0,
		};
	});

	const ranges = $derived.by(() => {
		const { tagBits, indexBits, offsetBits } = geom;
		const tagHi = 31;
		const tagLo = 32 - tagBits;
		const idxHi = tagLo - 1;
		const idxLo = offsetBits;
		const offHi = offsetBits - 1;
		const fmt = (hi: number, lo: number, n: number) => (n <= 0 ? 'none' : hi === lo ? `${hi}` : `${hi}:${lo}`);
		return {
			tag: fmt(tagHi, tagLo, tagBits),
			index: fmt(idxHi, idxLo, indexBits),
			offset: fmt(offHi, 0, offsetBits),
		};
	});

	const segs = $derived([
		{ key: 'tag', label: 'tag', n: geom.tagBits, tone: 'tag' },
		{ key: 'index', label: 'index', n: geom.indexBits, tone: 'index' },
		{ key: 'offset', label: 'offset', n: geom.offsetBits, tone: 'offset' },
	]);

	const setBoxes = $derived(Math.min(geom.sets, 64));
	const hex = (n: number, width = 8) => n.toString(16).toUpperCase().padStart(width, '0');
</script>

<figure class="geom">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>One address, three fields</h3>
		</div>
	</div>
	<p class="lede">
		Pick a cache and type an address. The low bits are the offset, the next bits the index, the top bits
		the tag. A hit needs the index to land in the set and the tag to match.
	</p>

	<div class="controls">
		<label
			>cache size
			<select bind:value={size}>
				{#each SIZES as s (s)}<option value={s}>{s / 1024} KiB</option>{/each}
			</select>
		</label>
		<label
			>line size
			<select bind:value={line}>
				{#each LINES as l (l)}<option value={l}>{l} B</option>{/each}
			</select>
		</label>
		<label
			>ways
			<select bind:value={ways}>
				{#each WAYS as w (w)}<option value={w}>{w} way{w > 1 ? 's' : ''}</option>{/each}
			</select>
		</label>
		<label
			>address
			<input type="text" bind:value={addrText} spellcheck="false" />
		</label>
	</div>

	<div class="bar" aria-label="The address split into tag, index, and offset">
		{#each segs as s (s.key)}
			{#if s.n > 0}
				<div class="field {s.tone}" style={`flex: ${s.n}`}>
					<span class="fname">{s.label}</span>
					<span class="frange tabular">{s.n}b</span>
				</div>
			{/if}
		{/each}
	</div>
	<div class="ruler"><span>bit 31</span><span>bit 0</span></div>

	<div class="readout">
		<div>
			<p class="eyebrow">tag bits</p>
			<p class="val tabular">{ranges.tag}</p>
		</div>
		<div>
			<p class="eyebrow">index bits</p>
			<p class="val tabular">{ranges.index}</p>
		</div>
		<div>
			<p class="eyebrow">offset bits</p>
			<p class="val tabular">{ranges.offset}</p>
		</div>
		<div>
			<p class="eyebrow">sets</p>
			<p class="val tabular">{geom.sets}</p>
		</div>
	</div>

	<div class="worked">
		<p>
			Address <span class="tabular">0x{hex(addr, 8)}</span> is block
			<span class="tabular">{map.block}</span>, byte <span class="tabular">{map.offset}</span> inside the
			line. The index sends it to set <span class="tabular">{map.set}</span> with tag
			<span class="tabular">0x{hex(map.tag)}</span>.
		</p>
	</div>

	<div class="sets" aria-label="The sets, with the selected one highlighted">
		{#each Array(setBoxes) as _, i (i)}
			<div class="setbox" class:on={i === map.set} title={`set ${i}`}>
				<span class="tabular">{i}</span>
			</div>
		{/each}
	</div>
	{#if geom.sets > setBoxes}
		<p class="hint tabular">showing the first {setBoxes} of {geom.sets} sets</p>
	{/if}

	<div class="keys">
		<span><i class="tag"></i>tag, compared</span>
		<span><i class="index"></i>index, picks the set</span>
		<span><i class="offset"></i>offset, picks the byte</span>
	</div>
</figure>

<style>
	.geom {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1.1rem 1.2rem 1.2rem;
	}
	.head h3 {
		font-size: 1.05rem;
		margin: 0.2rem 0 0;
	}
	.lede {
		margin: 0.5rem 0 0.9rem;
		font-size: 0.87rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.7rem 1.1rem;
		margin-bottom: 1rem;
	}
	.controls label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.controls select,
	.controls input {
		font: inherit;
		font-size: 0.85rem;
		text-transform: none;
		letter-spacing: normal;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.3rem 0.45rem;
	}
	.controls input {
		width: 8rem;
		font-family: var(--font-data);
	}
	.bar {
		display: flex;
		gap: 3px;
	}
	.field {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.1rem;
		min-width: 1.6rem;
		padding: 0.6rem 0.2rem;
		border-radius: 6px;
		border: 1px solid var(--hairline-strong);
		overflow: hidden;
	}
	.field.tag {
		background: color-mix(in oklab, var(--copper) 18%, var(--die));
		border-color: var(--copper);
	}
	.field.index {
		background: color-mix(in oklab, var(--signal) 16%, var(--die));
		border-color: var(--signal);
	}
	.field.offset {
		background: color-mix(in oklab, var(--chart-6) 24%, var(--die));
		border-color: var(--chart-6);
	}
	.fname {
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--ink);
	}
	.frange {
		font-size: 0.62rem;
		color: var(--steel);
	}
	.ruler {
		display: flex;
		justify-content: space-between;
		margin-top: 0.3rem;
		font-family: var(--font-data);
		font-size: 0.66rem;
		color: var(--steel);
	}
	.readout {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.6rem;
		margin-top: 0.9rem;
	}
	.readout .eyebrow {
		margin: 0;
	}
	.readout .val {
		margin: 0.1rem 0 0;
		font-size: 1rem;
		color: var(--ink);
	}
	.worked {
		margin-top: 0.9rem;
		padding: 0.6rem 0.8rem;
		background: var(--sunken);
		border-radius: var(--radius);
		font-size: 0.86rem;
	}
	.worked p {
		margin: 0;
	}
	.worked .tabular {
		color: var(--copper);
	}
	.sets {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
		margin-top: 0.9rem;
	}
	.setbox {
		width: 1.7rem;
		height: 1.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--hairline);
		border-radius: 4px;
		background: var(--sunken);
		font-size: 0.62rem;
		color: var(--steel);
	}
	.setbox.on {
		border-color: var(--signal);
		background: var(--wash);
		color: var(--ink);
	}
	.hint {
		margin: 0.4rem 0 0;
		font-size: 0.72rem;
		color: var(--steel);
	}
	.keys {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.1rem;
		margin-top: 0.9rem;
		font-size: 0.76rem;
		color: var(--steel);
	}
	.keys span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.keys i {
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 3px;
		border: 1px solid var(--hairline-strong);
	}
	.keys i.tag {
		background: color-mix(in oklab, var(--copper) 40%, var(--die));
	}
	.keys i.index {
		background: color-mix(in oklab, var(--signal) 40%, var(--die));
	}
	.keys i.offset {
		background: color-mix(in oklab, var(--chart-6) 45%, var(--die));
	}
</style>
