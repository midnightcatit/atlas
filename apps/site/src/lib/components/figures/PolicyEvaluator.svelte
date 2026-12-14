<script lang="ts">
	/**
	 * A policy evaluator, small enough to read. Default is deny. An allow rule grants
	 * an action; an explicit deny rule overrides any allow, which is how an operator
	 * can lock a dangerous action even under a broad grant. Change the role and watch
	 * the decisions. This is the same shape the lab builds.
	 */
	type Effect = 'allow' | 'deny';
	interface Statement {
		effect: Effect;
		roles: string[];
		actions: string[];
	}

	const statements: Statement[] = [
		{ effect: 'allow', roles: ['viewer', 'editor', 'admin'], actions: ['read'] },
		{ effect: 'allow', roles: ['editor', 'admin'], actions: ['write'] },
		{ effect: 'allow', roles: ['admin'], actions: ['*'] },
		{ effect: 'deny', roles: ['admin'], actions: ['delete'] },
	];
	const roles = ['viewer', 'editor', 'admin'];
	const actions = ['read', 'write', 'delete', 'manage'];

	let role = $state('editor');

	function matches(patterns: string[], value: string): boolean {
		return patterns.some((p) => p === '*' || p === value);
	}
	function evaluate(r: string, action: string): boolean {
		let allowed = false;
		for (const s of statements) {
			if (matches(s.roles, r) && matches(s.actions, action)) {
				if (s.effect === 'deny') return false;
				allowed = true;
			}
		}
		return allowed;
	}
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Allow or deny, with deny winning</h3>
		<p class="lede">
			Pick a role. Each action is decided by the rules below: default deny, then an allow, then an
			explicit deny that overrides any allow.
		</p>
	</div>

	<div class="roles" role="group" aria-label="Role">
		{#each roles as r (r)}
			<button type="button" class:on={r === role} onclick={() => (role = r)}>{r}</button>
		{/each}
	</div>

	<div class="grid">
		<table>
			<thead>
				<tr><th>action</th><th>decision</th></tr>
			</thead>
			<tbody>
				{#each actions as a (a)}
					{@const ok = evaluate(role, a)}
					<tr>
						<td class="act">{a}</td>
						<td><span class="chip" class:allow={ok} class:deny={!ok}>{ok ? 'allow' : 'deny'}</span></td>
					</tr>
				{/each}
			</tbody>
		</table>

		<ol class="rules">
			{#each statements as s (s.effect + s.actions.join())}
				<li>
					<span class="eff" class:deny={s.effect === 'deny'}>{s.effect}</span>
					<span class="code">{s.actions.join(', ')}</span>
					<span class="for">for {s.roles.join(', ')}</span>
				</li>
			{/each}
		</ol>
	</div>

	<figcaption>
		The admin role is granted every action, then denied delete, and the deny wins. That ordering is
		deliberate: it lets a security team carve an exception out of a broad grant without rewriting it,
		and it means an allow can never quietly outrank a deny.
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
		margin: 0 0 0.8rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	.roles {
		display: flex;
		gap: 0.4rem;
		flex-wrap: wrap;
	}
	.roles button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.9rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.roles button.on {
		border-color: var(--signal);
		color: var(--signal);
		background: var(--wash);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(12rem, 16rem) 1fr;
		gap: 1.2rem;
		margin-top: 1rem;
		align-items: start;
	}
	@media (max-width: 520px) {
		.grid { grid-template-columns: 1fr; }
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th {
		font-family: var(--font-data);
		font-size: 0.62rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
		text-align: left;
		padding: 0.2rem 0.4rem;
	}
	td {
		padding: 0.28rem 0.4rem;
		border-top: 1px solid var(--hairline);
		font-size: 0.85rem;
	}
	td.act {
		font-family: var(--font-data);
	}
	.chip {
		font-family: var(--font-data);
		font-size: 0.72rem;
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		border: 1px solid;
	}
	.chip.allow {
		color: var(--chart-4);
		border-color: var(--chart-4);
		background: color-mix(in oklab, var(--chart-4) 14%, var(--die));
	}
	.chip.deny {
		color: var(--copper);
		border-color: var(--copper);
		background: color-mix(in oklab, var(--copper) 14%, var(--die));
	}
	.rules {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.35rem;
	}
	.rules li {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		font-size: 0.8rem;
		flex-wrap: wrap;
	}
	.eff {
		font-family: var(--font-data);
		font-size: 0.68rem;
		color: var(--chart-4);
		min-width: 3rem;
	}
	.eff.deny {
		color: var(--copper);
	}
	.code {
		font-family: var(--font-data);
		color: var(--ink);
	}
	.for {
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
