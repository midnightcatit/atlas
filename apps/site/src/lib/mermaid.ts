/**
 * Client-side mermaid. Mermaid cannot run during prerender, so this is imported
 * only from onMount. It draws every `.mermaid` block on the page with the site's
 * own palette, then announces the render so the diagram zoom viewer can upgrade
 * the fresh svgs.
 */
type Mermaid = (typeof import('mermaid'))['default'];

let pending: Promise<Mermaid> | null = null;
let configured = false;

function cssVar(name: string): string {
	return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

async function getMermaid(): Promise<Mermaid> {
	pending ??= import('mermaid').then((m) => m.default);
	return pending;
}

/** Draw any not-yet-drawn mermaid blocks inside `root`. Safe to call repeatedly. */
export async function renderMermaid(root: ParentNode = document): Promise<void> {
	const blocks = Array.from(root.querySelectorAll<HTMLElement>('.mermaid')).filter(
		(el) => el.dataset.processed !== 'true' && el.querySelector('svg') === null,
	);
	if (blocks.length === 0) return;

	const mermaid = await getMermaid();
	if (!configured) {
		mermaid.initialize({
			startOnLoad: false,
			securityLevel: 'strict',
			theme: 'base',
			fontFamily: cssVar('--font-data') || 'ui-monospace, monospace',
			themeVariables: {
				background: cssVar('--die'),
				primaryColor: cssVar('--wash'),
				primaryBorderColor: cssVar('--signal'),
				primaryTextColor: cssVar('--ink'),
				secondaryColor: cssVar('--sunken'),
				lineColor: cssVar('--steel'),
				textColor: cssVar('--ink'),
				fontSize: '13px',
			},
		});
		configured = true;
	}

	await mermaid.run({ nodes: blocks });
	window.dispatchEvent(new CustomEvent('mermaid:rendered'));
}
