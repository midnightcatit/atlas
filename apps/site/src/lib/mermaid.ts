/**
 * Client-side mermaid. Mermaid cannot run during prerender, so this is imported
 * only from onMount. It draws every `.mermaid` block on the page with the site's
 * own palette, one block at a time so a single bad diagram cannot stop the rest,
 * then announces the render so the diagram zoom viewer can upgrade the fresh svgs.
 *
 * It uses `mermaid.render` rather than `mermaid.run`: `run` walks the DOM for its
 * own bookkeeping and throws on this page shape, while `render` returns the svg
 * for us to place, which is both simpler and stable.
 */
type Mermaid = (typeof import('mermaid'))['default'];

let pending: Promise<Mermaid> | null = null;
let configured = false;
let diagrams = 0;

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
			logLevel: 'fatal',
			fontFamily: cssVar('--font-data') || 'ui-monospace, monospace',
			themeVariables: {
				background: cssVar('--die'),
				primaryColor: cssVar('--wash'),
				primaryBorderColor: cssVar('--signal'),
				primaryTextColor: cssVar('--ink'),
				secondaryColor: cssVar('--sunken'),
				tertiaryColor: cssVar('--die'),
				lineColor: cssVar('--steel'),
				textColor: cssVar('--ink'),
				clusterBkg: cssVar('--sunken'),
				clusterBorder: cssVar('--hairline'),
				edgeLabelBackground: cssVar('--die'),
				fontSize: '13px',
			},
			flowchart: { curve: 'basis', htmlLabels: true, padding: 12 },
		});
		configured = true;
	}

	for (const block of blocks) {
		const code = block.textContent ?? '';
		try {
			const { svg } = await mermaid.render(`m2m-diagram-${diagrams++}`, code);
			block.innerHTML = svg;
			block.dataset.processed = 'true';
		} catch (error) {
			const message =
				error && typeof error === 'object' && 'message' in error
					? String((error as { message: unknown }).message)
					: String(error);
			console.warn('mermaid: a diagram failed to render:', message);
			block.dataset.mermaidError = 'true';
		}
	}

	window.dispatchEvent(new CustomEvent('mermaid:rendered'));
}
