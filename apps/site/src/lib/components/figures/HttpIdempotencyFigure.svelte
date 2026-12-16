<script lang="ts">
	/**
	 * A tiny store behind a few HTTP requests, so the idempotency distinction is
	 * something you press. A POST creates a new item every time it is sent. A PUT to
	 * an existing item replaces it, so sending it twice leaves the store as one item,
	 * which is why a client that retries a PUT after a timeout is safe and one that
	 * retries a POST is not.
	 *
	 * The routes and status codes are the lab's.
	 */
	let items = $state<string[]>([]);
	let status = $state<{ code: number; reason: string } | null>(null);
	let log = $state<string[]>([]);

	function record(line: string, code: number, reason: string) {
		status = { code, reason };
		log = [...log, `${line}  ->  ${code} ${reason}`].slice(-6);
	}

	function post() {
		items = [...items, 'milk'];
		record('POST   /items', 201, 'Created');
	}
	function put() {
		if (items.length < 1) {
			record('PUT    /items/1', 404, 'Not Found');
			return;
		}
		items = items.map((v, i) => (i === 0 ? 'oat milk' : v));
		record('PUT    /items/1', 200, 'OK');
	}
	function getOne() {
		if (items.length < 1) {
			record('GET    /items/1', 404, 'Not Found');
			return;
		}
		record('GET    /items/1', 200, 'OK');
	}
	function del() {
		if (items.length < 1) {
			record('DELETE /items/1', 404, 'Not Found');
			return;
		}
		items = items.slice(1);
		record('DELETE /items/1', 204, 'No Content');
	}
	function reset() {
		items = [];
		status = null;
		log = [];
	}
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Retry a POST, then retry a PUT</h3>
		<p class="lede">
			Send each request a few times. A POST is not idempotent, so two of them leave two items. A PUT
			is idempotent, so two of them leave one, which is why a retry after a timeout is safe for one
			and not the other.
		</p>
	</div>

	<div class="controls" role="group" aria-label="Requests">
		<button type="button" onclick={post}>POST /items</button>
		<button type="button" onclick={put}>PUT /items/1</button>
		<button type="button" onclick={getOne}>GET /items/1</button>
		<button type="button" onclick={del}>DELETE /items/1</button>
		<button type="button" class="reset" onclick={reset}>Reset</button>
	</div>

	<div class="body">
		<div class="store">
			<p class="lbl">
				store <span class="tabular">({items.length} {items.length === 1 ? 'item' : 'items'})</span>
			</p>
			<ul aria-live="polite">
				{#each items as item, i (i)}
					<li><span class="tabular">{i + 1}.</span> {item}</li>
				{/each}
			</ul>
			{#if items.length === 0}
				<p class="empty">empty</p>
			{/if}
		</div>

		<div class="side">
			<p class="status" aria-live="polite">
				{#if status}
					last: <b class="tabular">{status.code}</b> {status.reason}
				{:else}
					no request yet
				{/if}
			</p>
			<ol class="log" aria-live="polite">
				{#each log as line, i (i)}
					<li class="tabular">{line}</li>
				{/each}
			</ol>
		</div>
	</div>

	<figcaption>
		Because a lost reply looks the same as a request that never arrived, a client has to be able to
		retry. PUT and DELETE leave the same state however many times they run, so the retry is safe.
		POST creates a resource, so a payment API asks for an idempotency key instead.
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
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.78rem;
		font-family: var(--font-data);
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.body {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin-top: 1rem;
		align-items: start;
	}
	@media (max-width: 560px) {
		.body {
			grid-template-columns: 1fr;
		}
	}
	.lbl {
		margin: 0 0 0.3rem;
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.store ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.store li {
		padding: 0.25rem 0.5rem;
		border: 1px solid var(--hairline);
		border-radius: 6px;
		background: var(--sunken);
		font-size: 0.84rem;
		margin-bottom: 0.25rem;
	}
	.store li .tabular {
		color: var(--steel);
		margin-right: 0.4rem;
	}
	.empty {
		margin: 0;
		font-size: 0.84rem;
		color: var(--steel);
	}
	.status {
		margin: 0 0 0.5rem;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.status b {
		font-size: 1rem;
		color: var(--signal);
	}
	.log {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.log li {
		font-size: 0.74rem;
		color: var(--steel);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
