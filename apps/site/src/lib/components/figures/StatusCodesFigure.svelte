<script lang="ts">
	/**
	 * The five families of HTTP status code, drawn as a ladder. The first digit is the
	 * whole message: information, success, redirect, the client is wrong, the server
	 * is wrong. The full list is long; the families are what a caller branches on.
	 */
	const rows = [
		{ code: '1xx', cls: 'info', family: 'informational', ex: '100 Continue, 101 Switching Protocols' },
		{ code: '2xx', cls: 'ok', family: 'success', ex: '200 OK, 201 Created, 204 No Content' },
		{ code: '3xx', cls: 'redir', family: 'redirect', ex: '301 Moved Permanently, 304 Not Modified' },
		{ code: '4xx', cls: 'client', family: 'client error', ex: '400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 429 Too Many Requests' },
		{ code: '5xx', cls: 'server', family: 'server error', ex: '500 Internal Server Error, 503 Service Unavailable' },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The five families of status code</h3>
		<p class="lede">
			The first digit tells you who is at fault and what the caller should do next. A handler that
			gets a 5xx should retry; a 4xx should not, because the same request will fail the same way.
		</p>
	</div>
	<svg viewBox="0 0 680 300" role="img" aria-label="Five rows, one per status code family, with the meaning and example codes">
		{#each rows as r, i (r.code)}
			{@const y = 16 + i * 54}
			<rect class="chip {r.cls}" x="16" y={y} width="74" height="40" rx="6" />
			<text class="code" x="53" y={y + 26}>{r.code}</text>
			<text class="family" x="106" y={y + 18}>{r.family}</text>
			<text class="ex" x="106" y={y + 35}>{r.ex}</text>
		{/each}
		<text class="note" x="16" y="290">a 2xx means the request did what it said; the exact code is a contract between client and server</text>
	</svg>
	<figcaption>
		Status codes are the part of a response a program reads first. 200 means success, 201 means a
		resource was created and the response should carry its location, 204 means success with no body.
		Redirects move a client to another address, with 301 permanent and 304 telling a client its cached
		copy is still good. The 4xx range blames the request and the 5xx range blames the server, which is
		exactly the split a retry loop needs: retry a 5xx, and surface a 4xx.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.8rem;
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
		margin: 0.6rem auto 0;
	}
	.chip {
		stroke: var(--die);
		stroke-width: 2;
	}
	.chip.info {
		fill: color-mix(in oklab, var(--steel) 40%, var(--die));
	}
	.chip.ok {
		fill: color-mix(in oklab, var(--chart-1) 45%, var(--die));
	}
	.chip.redir {
		fill: color-mix(in oklab, var(--chart-2) 40%, var(--die));
	}
	.chip.client {
		fill: color-mix(in oklab, var(--copper) 50%, var(--die));
	}
	.chip.server {
		fill: color-mix(in oklab, var(--chart-7) 45%, var(--die));
	}
	.code {
		font-family: var(--font-data);
		font-size: 15px;
		font-weight: 600;
		fill: var(--ink);
		text-anchor: middle;
	}
	.family {
		font-family: var(--font-display);
		font-size: 12.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.ex {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	.note {
		font-family: var(--font-body);
		font-size: 10px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
