<script lang="ts">
	/**
	 * The common addressing modes, each as the arithmetic that produces the operand
	 * or its address. The mode is part of the instruction, so the ISA decides which
	 * of these are one instruction and which need several.
	 */
	type Mode = { name: string; formula: string; boxes: string[]; note: string };
	const modes: Mode[] = [
		{ name: 'Immediate', formula: 'operand = imm', boxes: ['imm'], note: 'a constant baked into the instruction' },
		{ name: 'Register', formula: 'operand = R[rs]', boxes: ['R[rs]'], note: 'the value already in a register' },
		{ name: 'Base + offset', formula: 'addr = R[rs] + imm', boxes: ['R[rs]', '+ imm', 'addr', 'M[addr]'], note: 'a field inside a struct' },
		{ name: 'PC-relative', formula: 'addr = PC + imm', boxes: ['PC', '+ imm', 'addr'], note: 'a branch target, position independent' },
	];
</script>

<figure class="schematic">
	<div class="rows">
		{#each modes as m (m.name)}
			<div class="row">
				<div class="name">
					<strong>{m.name}</strong>
					<span class="note">{m.note}</span>
				</div>
				<div class="formula tabular">{m.formula}</div>
				<div class="chain">
					{#each m.boxes as b, i (i)}
						{#if i > 0}<span class="arrow">→</span>{/if}
						<span class="box tabular" class:op={b.startsWith('+')}>{b}</span>
					{/each}
				</div>
			</div>
		{/each}
	</div>
	<figcaption>
		Richer modes pack more work into one instruction, which shortens the program but lengthens the decode.
		A load/store machine keeps the modes few and simple, and lets the compiler spell out the rest.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.rows {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.row {
		display: grid;
		grid-template-columns: 10rem 1fr;
		gap: 0.3rem 1rem;
		align-items: center;
		padding-bottom: 0.7rem;
		border-bottom: 1px solid var(--hairline);
	}
	.row:last-child {
		border-bottom: 0;
	}
	.name {
		display: flex;
		flex-direction: column;
	}
	.name strong {
		font-family: var(--font-display);
		font-size: 0.92rem;
	}
	.note {
		font-size: 0.76rem;
		color: var(--steel);
	}
	.formula {
		grid-column: 2;
		font-size: 0.82rem;
		color: var(--copper);
	}
	.chain {
		grid-column: 2;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		flex-wrap: wrap;
	}
	.box {
		font-size: 0.78rem;
		padding: 0.15rem 0.5rem;
		border: 1px solid var(--hairline-strong);
		border-radius: 5px;
		background: var(--sunken);
		color: var(--ink);
	}
	.box.op {
		border-style: dashed;
		color: var(--steel);
	}
	.arrow {
		color: var(--hairline-strong);
		font-family: var(--font-data);
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
