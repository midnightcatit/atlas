<script lang="ts">
	/**
	 * The programmer's model: what the ISA promises a program can see. A bank of
	 * registers, a program counter, the condition flags, and memory, with the ALU
	 * between them. Everything the microarchitecture does later has to keep this
	 * picture true.
	 */
	const regs = ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'];
</script>

<figure class="schematic">
	<svg viewBox="0 0 560 300" role="img" aria-label="The programmer's model: registers, program counter, flags, memory, and the ALU">
		<defs>
			<marker id="m2m-arrow-pm" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--steel)" />
			</marker>
		</defs>

		<!-- fetch path -->
		<rect class="block" x="200" y="24" width="90" height="36" rx="6" />
		<text class="blabel" x="245" y="47">PC</text>
		<rect class="block" x="340" y="24" width="190" height="36" rx="6" />
		<text class="blabel" x="435" y="47">instruction memory</text>
		<line class="wire" x1="290" y1="42" x2="336" y2="42" marker-end="url(#m2m-arrow-pm)" />

		<!-- registers -->
		<rect class="block" x="30" y="90" width="150" height="180" rx="8" />
		<text class="btitle" x="105" y="112">registers</text>
		{#each regs as r, i (r)}
			<rect class="cell" x="44" y={124 + i * 18} width="122" height="15" rx="3" />
			<text class="rl" x="105" y={135 + i * 18}>{r}</text>
		{/each}

		<!-- ALU -->
		<rect class="block alu" x="240" y="120" width="90" height="80" rx="8" />
		<text class="blabel" x="285" y="165">ALU</text>

		<!-- data memory -->
		<rect class="block" x="390" y="110" width="150" height="100" rx="8" />
		<text class="blabel" x="465" y="165">data memory</text>

		<!-- flags -->
		<rect class="block" x="240" y="230" width="90" height="40" rx="6" />
		<text class="blabel" x="285" y="255">flags</text>

		<!-- data flow -->
		<line class="wire" x1="180" y1="145" x2="240" y2="145" marker-end="url(#m2m-arrow-pm)" />
		<text class="edge" x="208" y="138">ops</text>
		<line class="wire" x1="240" y1="175" x2="180" y2="175" marker-end="url(#m2m-arrow-pm)" />
		<text class="edge" x="208" y="192">result</text>
		<line class="wire" x1="330" y1="160" x2="390" y2="160" marker-end="url(#m2m-arrow-pm)" />
		<text class="edge" x="360" y="153">load/store</text>
		<line class="wire" x1="285" y1="200" x2="285" y2="230" marker-end="url(#m2m-arrow-pm)" />
	</svg>
	<figcaption>
		Registers hold the working values, the program counter points at the next instruction, flags record the
		last comparison, and memory is the rest. The instruction set is the contract over exactly this.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.8rem 1rem 0.6rem;
	}
	.schematic svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 38rem;
		margin: 0 auto;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
		text-align: center;
	}
	.wire {
		stroke: var(--steel);
		stroke-width: 1.5;
	}
	.block {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.6;
	}
	.block.alu {
		fill: color-mix(in oklab, var(--signal) 12%, var(--die));
		stroke: var(--signal);
	}
	.cell {
		fill: var(--die);
		stroke: var(--hairline);
		stroke-width: 1;
	}
	.blabel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.btitle {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.rl {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.edge {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
	}
</style>
