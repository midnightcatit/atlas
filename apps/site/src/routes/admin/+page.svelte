<script lang="ts">
	type Grant = {
		email: string;
		grant: { grantedAt: string; by: string; note?: string; admin?: boolean };
		signIns: string[];
	};
	type AuditEntry = {
		at: string;
		by: string;
		action: 'grant' | 'revoke' | 'admin' | 'unadmin';
		email: string;
		note?: string;
	};
	type Payload = {
		baseline: { admins: string[]; adminDomains: string[]; domains: string[] };
		grants: Grant[];
		audit: AuditEntry[];
	};

	let data = $state<Payload | null>(null);
	let status = $state<'loading' | 'ready' | 'denied' | 'error'>('loading');
	let message = $state('');
	let email = $state('');
	let note = $state('');
	let busy = $state(false);

	async function load() {
		try {
			const res = await fetch('/admin/api/grants', { headers: { accept: 'application/json' } });
			if (res.status === 401 || res.status === 403) {
				status = 'denied';
				return;
			}
			if (!res.ok) {
				status = 'error';
				return;
			}
			data = (await res.json()) as Payload;
			status = 'ready';
		} catch {
			status = 'error';
		}
	}

	$effect(() => {
		void load();
	});

	async function add(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		busy = true;
		message = '';
		try {
			const res = await fetch('/admin/api/grants', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email, note }),
			});
			const body = (await res.json().catch(() => null)) as (Payload & { message?: string }) | null;
			if (!res.ok || !body) {
				message = body?.message ?? 'Could not add that address.';
				return;
			}
			data = body;
			email = '';
			note = '';
			message = 'Added.';
		} finally {
			busy = false;
		}
	}

	async function remove(target: string) {
		if (busy) return;
		busy = true;
		message = '';
		try {
			const res = await fetch('/admin/api/grants/remove', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email: target }),
			});
			const body = (await res.json().catch(() => null)) as (Payload & { message?: string }) | null;
			if (!res.ok || !body) {
				message = body?.message ?? 'Could not remove that address.';
				return;
			}
			data = body;
			message = 'Removed.';
		} finally {
			busy = false;
		}
	}

	async function setAdmin(target: string, admin: boolean) {
		if (busy) return;
		busy = true;
		message = '';
		try {
			const res = await fetch('/admin/api/grants/admin', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email: target, admin }),
			});
			const body = (await res.json().catch(() => null)) as (Payload & { message?: string }) | null;
			if (!res.ok || !body) {
				message = body?.message ?? 'Could not change that.';
				return;
			}
			data = body;
			message = admin ? 'Admin on.' : 'Admin off.';
		} finally {
			busy = false;
		}
	}

	function when(iso: string): string {
		const d = new Date(iso);
		return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
	}

	function actionLabel(action: AuditEntry['action']): string {
		if (action === 'grant') return 'added';
		if (action === 'revoke') return 'removed';
		if (action === 'admin') return 'admin on';
		return 'admin off';
	}
</script>

<svelte:head>
	<title>Access · metal to market</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<header class="head">
	<p class="eyebrow">Access</p>
	<h1>Who can read the private pages</h1>
	<p class="lede">
		Two addresses and one domain are admins by rule, and any address at an allowed domain can read
		the private pages. Everyone else is granted here, one at a time: a grant gives access, and
		flagging it as admin lets that person manage this list too. Every change takes effect on the
		next request.
	</p>
</header>

{#if status === 'loading'}
	<p class="note">Loading the list.</p>
{:else if status === 'denied'}
	<p class="note">This page is for an admin. Sign in with an admin account to manage the list.</p>
{:else if status === 'error'}
	<p class="note">The list could not be loaded. Try again in a moment.</p>
{:else if data}
	<section class="block">
		<h2>Baseline</h2>
		<p class="note">Set in code. Not removable here.</p>
		<ul class="baseline">
			<li>
				<span class="label">Admins</span>
				<span class="value mono">{data.baseline.admins.join(', ')}</span>
			</li>
			<li>
				<span class="label">Admin domains</span>
				<span class="value mono">{data.baseline.adminDomains.map((d) => `@${d}`).join(', ')}</span>
			</li>
			<li>
				<span class="label">Allowed domains</span>
				<span class="value mono">{data.baseline.domains.map((d) => `@${d}`).join(', ')}</span>
			</li>
		</ul>
	</section>

	<section class="block">
		<h2>Granted</h2>
		<form class="add" onsubmit={add}>
			<input
				type="email"
				name="email"
				bind:value={email}
				placeholder="name@example.com"
				aria-label="Email to grant"
				autocomplete="off"
				spellcheck="false"
				required
			/>
			<input
				type="text"
				name="note"
				bind:value={note}
				placeholder="Note (optional)"
				aria-label="Note"
				autocomplete="off"
			/>
			<button type="submit" disabled={busy}>Add</button>
		</form>
		<p class="status" role="status" aria-live="polite">{message}</p>

		{#if data.grants.length > 0}
			<table class="grants">
				<thead>
					<tr>
						<th>Email</th>
						<th>Added</th>
						<th>By</th>
						<th>Note</th>
						<th>Sign-ins</th>
						<th>Admin</th>
						<th><span class="sr-only">Remove</span></th>
					</tr>
				</thead>
				<tbody>
					{#each data.grants as row (row.email)}
						<tr>
							<td class="mono">{row.email}</td>
							<td class="mono">{when(row.grant.grantedAt)}</td>
							<td class="mono">{row.grant.by}</td>
							<td>{row.grant.note ?? ''}</td>
							<td class="mono">{row.signIns.length ? when(row.signIns[0]!) : 'never'}</td>
							<td>
								<button
									type="button"
									class="role"
									class:on={row.grant.admin === true}
									disabled={busy}
									aria-pressed={row.grant.admin === true}
									onclick={() => setAdmin(row.email, row.grant.admin !== true)}
								>
									{row.grant.admin ? 'Admin' : 'Make admin'}
								</button>
							</td>
							<td>
								<button
									type="button"
									class="remove"
									disabled={busy}
									onclick={() => remove(row.email)}
								>
									Remove
								</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{:else}
			<p class="note">No addresses are granted yet. The baseline above is the whole list.</p>
		{/if}
	</section>

	<section class="block">
		<h2>Recent changes</h2>
		{#if data.audit.length > 0}
			<ul class="audit">
				{#each data.audit.slice(0, 20) as entry (entry.at + entry.email + entry.action)}
					<li>
						<span class="mono">{when(entry.at)}</span>
						<span class="act" class:revoke={entry.action === 'revoke' || entry.action === 'unadmin'}>
							{actionLabel(entry.action)}
						</span>
						<span class="mono">{entry.email}</span>
						<span class="by">by <span class="mono">{entry.by}</span></span>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="note">No changes recorded yet.</p>
		{/if}
	</section>
{/if}

<style>
	.head {
		margin-bottom: 2rem;
	}
	.head h1 {
		font-size: var(--t-5);
		letter-spacing: -0.02em;
		margin: 0.5rem 0 0.8rem;
	}
	.lede {
		color: var(--ink);
		font-size: var(--t-2);
		line-height: 1.5;
		max-width: 44rem;
	}
	.note {
		color: var(--steel);
		font-size: var(--t-1);
	}
	.mono {
		font-family: var(--font-data);
		font-size: 0.85rem;
	}

	.block {
		margin-bottom: 2.4rem;
	}
	.block h2 {
		font-size: var(--t-3);
		margin-bottom: 0.6rem;
	}

	.baseline {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.4rem;
	}
	.baseline li {
		display: flex;
		gap: 0.9rem;
		align-items: baseline;
	}
	.baseline .label {
		flex: none;
		width: 9rem;
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.baseline .value {
		color: var(--ink);
	}

	.add {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 0.4rem;
	}
	.add input {
		font: inherit;
		font-size: var(--t-0);
		padding: 0.45rem 0.7rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
	}
	.add input[name='email'] {
		min-width: 16rem;
	}
	.add button {
		font: inherit;
		font-family: var(--font-data);
		font-size: var(--t-0);
		padding: 0.45rem 1rem;
		border: 1px solid var(--signal);
		border-radius: var(--radius);
		background: var(--wash);
		color: var(--signal);
		cursor: pointer;
	}
	.add button:disabled {
		opacity: 0.6;
		cursor: default;
	}
	.status {
		margin: 0 0 1rem;
		min-height: 1.1em;
		font-family: var(--font-data);
		font-size: var(--t-0);
		color: var(--steel);
	}

	.grants {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--t-0);
	}
	.grants th,
	.grants td {
		text-align: left;
		padding: 0.5rem 0.7rem;
		border-bottom: 1px solid var(--hairline);
		vertical-align: baseline;
	}
	.grants th {
		font-family: var(--font-data);
		font-size: 0.7rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.grants td {
		color: var(--ink);
	}
	.remove {
		font: inherit;
		font-family: var(--font-data);
		font-size: 0.8rem;
		padding: 0.25rem 0.7rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--steel);
		cursor: pointer;
	}
	.remove:hover {
		border-color: var(--copper);
		color: var(--copper);
	}
	.remove:disabled {
		opacity: 0.6;
		cursor: default;
	}

	.role {
		font: inherit;
		font-family: var(--font-data);
		font-size: 0.8rem;
		padding: 0.25rem 0.7rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--steel);
		cursor: pointer;
		white-space: nowrap;
	}
	.role:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.role.on {
		border-color: var(--signal);
		background: var(--wash);
		color: var(--signal);
	}
	.role:disabled {
		opacity: 0.6;
		cursor: default;
	}

	.audit {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.35rem;
	}
	.audit li {
		display: flex;
		flex-wrap: wrap;
		gap: 0.7rem;
		align-items: baseline;
		font-size: var(--t-0);
		color: var(--steel);
	}
	.audit .act {
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.04em;
		color: var(--signal);
	}
	.audit .act.revoke {
		color: var(--copper);
	}
	.audit .by {
		color: var(--steel);
	}
</style>
