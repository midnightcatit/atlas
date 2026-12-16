<script lang="ts">
	/**
	 * Two ways to the same root, side by side. Bisection brackets a sign change and
	 * halves the interval, one bit of accuracy per step. Newton uses the derivative
	 * and roughly doubles the correct digits each step. Both run on x^2 - 2 = 0,
	 * whose root is the square root of two, so the value, the error, and the count
	 * of correct digits are on show as the reader steps each method.
	 */
	const ROOT = Math.SQRT2;
	const NEWTON_MAX = 6;
	const BISECTION_MAX = 52;

	function newtonSeq(): number[] {
		const xs = [1];
		let x = 1;
		for (let i = 0; i < NEWTON_MAX; i++) {
			x = x / 2 + 1 / x;
			xs.push(x);
		}
		return xs;
	}
	function bisectionSeq(): number[] {
		const xs = [1];
		let a = 1;
		let b = 2;
		for (let i = 0; i < BISECTION_MAX; i++) {
			const m = (a + b) / 2;
			xs.push(m);
			if ((a * a - 2) * (m * m - 2) <= 0) b = m;
			else a = m;
		}
		return xs;
	}

	const newton = newtonSeq();
	const bisection = bisectionSeq();

	let nStep = $state(0);
	let bStep = $state(0);

	const stepNewton = () => (nStep = Math.min(NEWTON_MAX, nStep + 1));
	const stepBisection = () => (bStep = Math.min(BISECTION_MAX, bStep + 1));
	function stepBoth() {
		stepNewton();
		stepBisection();
	}
	function reset() {
		nStep = 0;
		bStep = 0;
	}

	const nVal = $derived(newton[nStep] ?? newton[newton.length - 1]!);
	const bVal = $derived(bisection[bStep] ?? bisection[bisection.length - 1]!);
	const nErr = $derived(Math.abs(nVal - ROOT));
	const bErr = $derived(Math.abs(bVal - ROOT));
	const digits = (e: number) => Math.max(0, Math.min(16, -Math.log10(e)));
	const fmt = (x: number) => x.toFixed(12);
	const err = (e: number) => e.toExponential(1);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>One bit a step, or twice the digits</h3>
		<p class="lede">
			Step each method on x^2 - 2 = 0. Bisection always converges and gains a bit per step; Newton
			jumps and doubles its correct digits, but only near a good start.
		</p>
	</div>

	<div class="methods" aria-live="polite">
		<div class="method">
			<div class="mhead">
				<span class="mname">Bisection</span>
				<span class="msteps tabular">{bStep} steps</span>
			</div>
			<span class="mval tabular">{fmt(bVal)}</span>
			<span class="merr tabular">error {err(bErr)}</span>
			<div class="bar"><span style={`width: ${(digits(bErr) / 16) * 100}%`}></span></div>
			<button type="button" onclick={stepBisection} disabled={bStep === BISECTION_MAX}>Step</button>
		</div>

		<div class="method">
			<div class="mhead">
				<span class="mname">Newton</span>
				<span class="msteps tabular">{nStep} steps</span>
			</div>
			<span class="mval tabular">{fmt(nVal)}</span>
			<span class="merr tabular">error {err(nErr)}</span>
			<div class="bar"><span style={`width: ${(digits(nErr) / 16) * 100}%`}></span></div>
			<button type="button" onclick={stepNewton} disabled={nStep === NEWTON_MAX}>Step</button>
		</div>
	</div>

	<div class="controls">
		<button type="button" onclick={stepBoth}>Step both</button>
		<button type="button" onclick={reset}>Reset</button>
		<span class="target tabular">root = {fmt(ROOT)}</span>
	</div>

	<figcaption>
		Bisection needs about fifty halvings to reach full double precision. Newton reaches it in about
		six steps, because each step roughly squares the error and doubles the correct digits. That speed
		is why almost every serious root finder, from a library square root to an implied-volatility
		solver, brackets with bisection and then finishes with Newton.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.methods {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
		gap: 0.8rem;
	}
	.method {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		padding: 0.7rem 0.8rem;
	}
	.mhead {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}
	.mname {
		font-family: var(--font-display);
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--ink);
	}
	.msteps {
		font-size: 0.75rem;
		color: var(--steel);
	}
	.mval {
		font-size: 1.05rem;
		color: var(--ink);
	}
	.merr {
		font-size: 0.74rem;
		color: var(--steel);
	}
	.bar {
		height: 6px;
		border-radius: 999px;
		background: var(--die);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--signal);
	}
	.method button {
		align-self: flex-start;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.8rem;
		font: inherit;
		font-size: 0.8rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.method button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.method button:not(:disabled):hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.controls {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		flex-wrap: wrap;
		margin-top: 0.8rem;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.target {
		margin-left: auto;
		font-size: 0.8rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
