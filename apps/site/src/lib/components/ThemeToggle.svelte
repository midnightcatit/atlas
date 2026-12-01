<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * Cycles light, dark, and follow-the-system. The choice is one attribute on
	 * the root, which the token block in app.css keys off, and it is remembered.
	 */
	type Theme = 'system' | 'light' | 'dark';

	let theme = $state<Theme>('system');

	onMount(() => {
		const saved = localStorage.getItem('m2m-theme') as Theme | null;
		theme = saved ?? 'system';
		apply(theme);
	});

	function apply(next: Theme) {
		const root = document.documentElement;
		if (next === 'system') root.removeAttribute('data-theme');
		else root.setAttribute('data-theme', next);
	}

	function cycle() {
		theme = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system';
		apply(theme);
		localStorage.setItem('m2m-theme', theme);
	}
</script>

<button type="button" class="toggle" onclick={cycle} aria-label={`Theme: ${theme}. Change theme.`}>
	<span class="swatch" aria-hidden="true"></span>
	<span class="tabular label">{theme}</span>
</button>

<style>
	.toggle {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		background: var(--die);
		border: 1px solid var(--hairline);
		border-radius: 999px;
		padding: 0.3rem 0.7rem 0.3rem 0.4rem;
		color: var(--steel);
		cursor: pointer;
		font: inherit;
	}
	.swatch {
		width: 0.95rem;
		height: 0.95rem;
		border-radius: 3px;
		border: 1px solid var(--hairline-strong);
		background: linear-gradient(135deg, var(--substrate) 50%, var(--ink) 50%);
	}
	.label {
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}
</style>
