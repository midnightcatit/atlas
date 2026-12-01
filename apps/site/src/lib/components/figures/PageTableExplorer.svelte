<script lang="ts">
	/**
	 * A page table and a TLB, walked by hand. A stream of virtual addresses goes
	 * through the TLB first; a hit is free, a miss walks the page table, and a miss
	 * on an unmapped page is a fault. Step through it and watch the hit rate change
	 * with the TLB size, and watch a hot page get evicted when the TLB is small.
	 */
	type Kind = 'hit' | 'walk' | 'fault';
	type Row = {
		vaddr: number;
		vpn: number;
		offset: number;
		kind: Kind;
		frame: number | null;
		tlbAfter: number[];
	};

	const PAGE_SHIFT = 12;
	const PAGE_SIZE = 1 << PAGE_SHIFT;

	// The mapped pages: virtual page number to physical frame. Page 9 is left
	// unmapped on purpose, so the cold stream can fault.
	const FRAMES: Record<number, number> = { 0: 10, 1: 11, 2: 12, 3: 13, 4: 14, 5: 15, 6: 16, 7: 17 };

	const STREAMS = {
		hot: {
			label: 'hot loop',
			addrs: [0x1000, 0x1004, 0x1008, 0x1000, 0x1004, 0x2000, 0x2004, 0x1000, 0x1004, 0x1008],
		},
		stride: {
			label: 'stride',
			addrs: [0x0000, 0x1000, 0x2000, 0x3000, 0x4000, 0x5000, 0x6000, 0x7000, 0x0000, 0x1000],
		},
		cold: {
			label: 'cold + fault',
			addrs: [0x1000, 0x2000, 0x3000, 0x4000, 0x5000, 0x6000, 0x7000, 0x0000, 0x9000, 0x1000],
		},
	} as const;

	type Preset = keyof typeof STREAMS;

	let preset = $state<Preset>('hot');
	let tlbEntries = $state(4);
	let cursor = $state(0);
	let tlb = $state<number[]>([]);
	let log = $state<Row[]>([]);

	const addrs = $derived(STREAMS[preset].addrs);
	const hits = $derived(log.filter((r) => r.kind === 'hit').length);
	const walks = $derived(log.filter((r) => r.kind === 'walk').length);
	const faults = $derived(log.filter((r) => r.kind === 'fault').length);
	const hitRate = $derived(log.length ? Math.round((hits / log.length) * 100) : 0);
	const done = $derived(cursor >= addrs.length);

	function reset() {
		cursor = 0;
		tlb = [];
		log = [];
	}

	function choosePreset(p: Preset) {
		preset = p;
		reset();
	}

	function chooseEntries(n: number) {
		tlbEntries = n;
		reset();
	}

	function step() {
		if (cursor >= addrs.length) return;
		const vaddr = addrs[cursor]!;
		const vpn = vaddr >>> PAGE_SHIFT;
		const offset = vaddr & (PAGE_SIZE - 1);
		let kind: Kind;
		let frame: number | null = null;

		if (tlb.includes(vpn)) {
			kind = 'hit';
			frame = FRAMES[vpn] ?? null;
			tlb = [vpn, ...tlb.filter((v) => v !== vpn)];
		} else {
			const f = FRAMES[vpn];
			if (f === undefined) {
				kind = 'fault';
			} else {
				kind = 'walk';
				frame = f;
				tlb = [vpn, ...tlb.filter((v) => v !== vpn)].slice(0, tlbEntries);
			}
		}

		log = [...log, { vaddr, vpn, offset, kind, frame, tlbAfter: [...tlb] }];
		cursor += 1;
	}

	function runAll() {
		while (cursor < addrs.length) step();
	}

	function hex(v: number): string {
		return `0x${v.toString(16).padStart(4, '0')}`;
	}
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>Translate a stream through the TLB</h3>
		</div>
		<div class="controls">
			<button type="button" onclick={step} disabled={done}>Step</button>
			<button type="button" onclick={runAll} disabled={done}>Run</button>
			<button type="button" onclick={reset}>Reset</button>
		</div>
	</div>

	<div class="settings">
		<div class="tabs">
			{#each Object.entries(STREAMS) as [key, s] (key)}
				<button
					type="button"
					class:active={preset === key}
					onclick={() => choosePreset(key as Preset)}
				>
					{s.label}
				</button>
			{/each}
		</div>
		<label class="entries">
			<span class="eyebrow">TLB entries</span>
			<select value={tlbEntries} onchange={(e) => chooseEntries(Number(e.currentTarget.value))}>
				{#each [1, 2, 4, 8] as n (n)}
					<option value={n}>{n}</option>
				{/each}
			</select>
		</label>
	</div>

	<div class="stats">
		<div class="stat"><span class="eyebrow">hits</span><span class="val hit tabular">{hits}</span></div>
		<div class="stat"><span class="eyebrow">walks</span><span class="val walk tabular">{walks}</span></div>
		<div class="stat"><span class="eyebrow">faults</span><span class="val fault tabular">{faults}</span></div>
		<div class="stat"><span class="eyebrow">hit rate</span><span class="val tabular">{hitRate}%</span></div>
		<div class="stat"><span class="eyebrow">progress</span><span class="val tabular">{cursor}/{addrs.length}</span></div>
	</div>

	<div class="panels">
		<div class="panel">
			<p class="eyebrow">TLB, most recent first</p>
			<div class="chips">
				{#if tlb.length === 0}
					<span class="empty">empty</span>
				{:else}
					{#each tlb as vpn, i (vpn)}
						<span class="chip" class:front={i === 0}>vpn {vpn}</span>
					{/each}
				{/if}
			</div>
		</div>
		<div class="panel">
			<p class="eyebrow">Page table</p>
			<div class="chips">
				{#each Object.entries(FRAMES) as [vpn, frame] (vpn)}
					<span class="chip pt">vpn {vpn} → frame {frame}</span>
				{/each}
			</div>
		</div>
	</div>

	<table class="log">
		<thead>
			<tr>
				<th>#</th><th>address</th><th>vpn</th><th>result</th><th>frame</th><th>TLB after</th>
			</tr>
		</thead>
		<tbody>
			{#each log as r, i (i)}
				<tr>
					<td>{i + 1}</td>
					<td>{hex(r.vaddr)}</td>
					<td>{r.vpn}</td>
					<td class={r.kind}>{r.kind}</td>
					<td>{r.frame ?? 'n/a'}</td>
					<td class="after">{r.tlbAfter.join(', ') || 'empty'}</td>
				</tr>
			{/each}
		</tbody>
	</table>

	<p class="note">
		Shrink the TLB to 1 entry and run the hot loop: the repeated pages evict each other and the hit rate
		collapses. The walk count is the number of times the hardware had to read the page table.
	</p>
</div>

<style>
	.lab {
		padding: 1.2rem 1.3rem 1.4rem;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		margin-bottom: 0.9rem;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.8rem;
		font: inherit;
		font-size: 0.78rem;
		color: var(--steel);
		background: none;
		cursor: pointer;
	}
	.controls button:hover:not(:disabled) {
		color: var(--ink);
		border-color: var(--signal);
	}
	.controls button:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.settings {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		margin-bottom: 1rem;
	}
	.tabs {
		display: flex;
		gap: 0.3rem;
		flex-wrap: wrap;
	}
	.tabs button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.7rem;
		font: inherit;
		font-size: 0.78rem;
		color: var(--steel);
		background: none;
		cursor: pointer;
	}
	.tabs button.active {
		color: var(--ink);
		border-color: var(--signal);
		background: var(--wash);
	}
	.entries {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}
	.entries select {
		font-family: var(--font-data);
		font-size: 0.82rem;
		color: var(--ink);
		background: var(--sunken);
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		padding: 0.2rem 0.4rem;
	}
	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.4rem;
		padding: 0.7rem 0.9rem;
		background: var(--sunken);
		border-radius: var(--radius);
		margin-bottom: 1rem;
	}
	.stat {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.val {
		font-size: 1.15rem;
		color: var(--ink);
	}
	.val.hit {
		color: var(--chart-4);
	}
	.val.walk {
		color: var(--copper);
	}
	.val.fault {
		color: var(--chart-7);
	}
	.panels {
		display: grid;
		gap: 1rem;
		grid-template-columns: minmax(0, 1fr);
		margin-bottom: 1rem;
	}
	@media (min-width: 720px) {
		.panels {
			grid-template-columns: 1fr 1fr;
		}
	}
	.panel .eyebrow {
		margin-bottom: 0.4rem;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.chip {
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--steel);
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.1rem 0.5rem;
	}
	.chip.front {
		color: var(--ink);
		border-color: var(--signal);
		background: var(--wash);
	}
	.chip.pt {
		color: var(--steel);
	}
	.empty {
		font-family: var(--font-data);
		font-size: 0.75rem;
		color: var(--steel);
	}
	.log {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.8rem;
	}
	.log th,
	.log td {
		text-align: left;
		padding: 0.3rem 0.6rem;
		border-bottom: 1px solid var(--hairline);
		font-family: var(--font-data);
		font-variant-numeric: tabular-nums;
	}
	.log th {
		color: var(--steel);
		font-weight: 500;
	}
	.log td.hit {
		color: var(--chart-4);
	}
	.log td.walk {
		color: var(--copper);
	}
	.log td.fault {
		color: var(--chart-7);
	}
	.log td.after {
		color: var(--steel);
	}
	.note {
		margin: 0.9rem 0 0;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
