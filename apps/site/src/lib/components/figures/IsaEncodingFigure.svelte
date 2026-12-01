<script lang="ts">
	/**
	 * Instruction formats as bit fields. The same 32-bit word is cut differently
	 * depending on what the opcode says it is, and decoding is just reading the
	 * fields back out. Pick a format and watch the layout change.
	 */
	type Tone = 'op' | 'reg' | 'imm' | 'funct';
	type Field = { name: string; bits: number; tone: Tone };
	type Format = { id: string; label: string; asm: string; fields: Field[] };

	const FORMATS: Format[] = [
		{
			id: 'R',
			label: 'R-type',
			asm: 'add rd, rs1, rs2',
			fields: [
				{ name: 'opcode', bits: 7, tone: 'op' },
				{ name: 'rd', bits: 5, tone: 'reg' },
				{ name: 'rs1', bits: 5, tone: 'reg' },
				{ name: 'rs2', bits: 5, tone: 'reg' },
				{ name: 'funct', bits: 10, tone: 'funct' },
			],
		},
		{
			id: 'I',
			label: 'I-type',
			asm: 'addi rd, rs1, imm  ·  load rd, imm(rs1)',
			fields: [
				{ name: 'opcode', bits: 7, tone: 'op' },
				{ name: 'rd', bits: 5, tone: 'reg' },
				{ name: 'rs1', bits: 5, tone: 'reg' },
				{ name: 'imm', bits: 15, tone: 'imm' },
			],
		},
		{
			id: 'S',
			label: 'S-type',
			asm: 'store rs2, imm(rs1)',
			fields: [
				{ name: 'opcode', bits: 7, tone: 'op' },
				{ name: 'rs1', bits: 5, tone: 'reg' },
				{ name: 'rs2', bits: 5, tone: 'reg' },
				{ name: 'imm', bits: 15, tone: 'imm' },
			],
		},
		{
			id: 'B',
			label: 'B-type',
			asm: 'beq rs1, rs2, offset',
			fields: [
				{ name: 'opcode', bits: 7, tone: 'op' },
				{ name: 'rs1', bits: 5, tone: 'reg' },
				{ name: 'rs2', bits: 5, tone: 'reg' },
				{ name: 'offset', bits: 15, tone: 'imm' },
			],
		},
	];

	let active = $state('R');
	const fmt = $derived(FORMATS.find((f) => f.id === active) ?? FORMATS[0]!);

	/** Bit ranges, most significant field first, from the top of the word down. */
	const ranged = $derived.by(() => {
		let hi = 31;
		return fmt.fields.map((f) => {
			const lo = hi - f.bits + 1;
			const range = `${hi}..${lo}`;
			hi = lo - 1;
			return { ...f, range, flex: f.bits };
		});
	});
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>Instruction formats, as bit fields</h3>
		</div>
		<div class="tabs">
			{#each FORMATS as f (f.id)}
				<button type="button" class:active={f.id === active} onclick={() => (active = f.id)}>
					{f.label}
				</button>
			{/each}
		</div>
	</div>

	<p class="asm tabular">{fmt.asm}</p>

	<div class="bar">
		{#each ranged as f (f.name)}
			<div class="field {f.tone}" style={`flex: ${f.flex}`}>
				<span class="fname">{f.name}</span>
				<span class="frange tabular">{f.range}</span>
			</div>
		{/each}
	</div>
	<div class="ruler"><span>bit 31</span><span>bit 0</span></div>

	<ul class="keys">
		<li><i class="op"></i>opcode</li>
		<li><i class="reg"></i>register</li>
		<li><i class="imm"></i>immediate</li>
		<li><i class="funct"></i>function</li>
	</ul>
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
		margin-bottom: 0.8rem;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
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
	.asm {
		margin: 0 0 0.9rem;
		font-size: 0.9rem;
		color: var(--copper);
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
		gap: 0.15rem;
		min-width: 0;
		padding: 0.7rem 0.2rem;
		border-radius: 6px;
		border: 1px solid var(--hairline-strong);
		overflow: hidden;
	}
	.field.op {
		background: color-mix(in oklab, var(--copper) 18%, var(--die));
		border-color: var(--copper);
	}
	.field.reg {
		background: color-mix(in oklab, var(--signal) 15%, var(--die));
		border-color: var(--signal);
	}
	.field.imm {
		background: color-mix(in oklab, var(--chart-6) 22%, var(--die));
		border-color: var(--chart-6);
	}
	.field.funct {
		background: var(--sunken);
	}
	.fname {
		font-family: var(--font-data);
		font-size: 0.82rem;
		color: var(--ink);
	}
	.frange {
		font-size: 0.66rem;
		color: var(--steel);
	}
	.ruler {
		display: flex;
		justify-content: space-between;
		margin-top: 0.35rem;
		font-family: var(--font-data);
		font-size: 0.68rem;
		color: var(--steel);
	}
	.keys {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.1rem;
		margin: 0.9rem 0 0;
		padding: 0;
		font-size: 0.78rem;
		color: var(--steel);
	}
	.keys li {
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
	.keys i.op {
		background: color-mix(in oklab, var(--copper) 40%, var(--die));
	}
	.keys i.reg {
		background: color-mix(in oklab, var(--signal) 40%, var(--die));
	}
	.keys i.imm {
		background: color-mix(in oklab, var(--chart-6) 45%, var(--die));
	}
	.keys i.funct {
		background: var(--sunken);
	}
</style>
