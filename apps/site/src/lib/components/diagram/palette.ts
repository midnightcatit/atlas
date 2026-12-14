/**
 * The concept map's own palette. Self-contained: the diagram is read over a long
 * sitting, so it wants near-white tints, strong ink and calm accents rather than
 * saturated product colour. One rail colour per node kind and one stroke per
 * edge kind, so the map reads by meaning.
 *
 * Every value is a plain hex so the contrast is exact. The light theme pairs
 * each rail with a near-white chip tint and a dark chip ink; the dark theme
 * mirrors it. Text pairs target WCAG AA (4.5:1); the thin rails target AA
 * non-text (3:1).
 */
import { EDGE_KINDS, NODE_KINDS, type GraphEdgeKind, type GraphNodeKind } from './types';

export type GraphTheme = 'light' | 'dark';

export interface KindColors {
	rail: string;
	chipBg: string;
	chipInk: string;
}

export interface GraphPalette {
	surface: string;
	ink: string;
	note: string;
	hairline: string;
	edge: string;
	edgeLabelInk: string;
	edgeKinds: Record<GraphEdgeKind, string>;
	pattern: string;
	focusRing: string;
	minimapNode: string;
	minimapMask: string;
	kinds: Record<GraphNodeKind, KindColors>;
}

export const GRAPH_PALETTE: Record<GraphTheme, GraphPalette> = {
	light: {
		surface: '#FCFDFF',
		ink: '#1B1E24',
		note: '#4A5260',
		hairline: '#E4E8EE',
		edge: '#6E7787',
		edgeLabelInk: '#3A414D',
		edgeKinds: {
			contains: '#6E7787',
			feeds: '#3C6FA6',
			depends: '#6C5CA8',
			calls: '#9A6B2F',
			extends: '#3F7E74'
		},
		pattern: '#C9D0DC',
		focusRing: '#4C5B8A',
		minimapNode: '#C9D0DC',
		minimapMask: 'rgba(252, 253, 255, 0.65)',
		kinds: {
			concept: { rail: '#3C6FA6', chipBg: '#E9F1F9', chipInk: '#2B5480' },
			number: { rail: '#6C5CA8', chipBg: '#F0EDF9', chipInk: '#51438A' },
			service: { rail: '#3F7E74', chipBg: '#E9F4F1', chipInk: '#2C6159' },
			system: { rail: '#5566A6', chipBg: '#EEF1FA', chipInk: '#3B4A86' },
			technique: { rail: '#4E7C46', chipBg: '#EBF3E8', chipInk: '#3A5F34' },
			tradeoff: { rail: '#A45A72', chipBg: '#F8EDF1', chipInk: '#82435A' },
			pitfall: { rail: '#9A6B2F', chipBg: '#F7EFE1', chipInk: '#7A521F' },
			protocol: { rail: '#8A5A9E', chipBg: '#F4EDF7', chipInk: '#6A4379' }
		}
	},
	dark: {
		surface: '#161A21',
		ink: '#EDEFF3',
		note: '#A8B0BE',
		hairline: '#2A303A',
		edge: '#8A93A2',
		edgeLabelInk: '#D7DCE4',
		edgeKinds: {
			contains: '#8A93A2',
			feeds: '#8FB6E0',
			depends: '#B3A6E6',
			calls: '#D6A868',
			extends: '#7FC3B7'
		},
		pattern: '#2E3642',
		focusRing: '#B3C0EC',
		minimapNode: '#39424F',
		minimapMask: 'rgba(22, 26, 33, 0.65)',
		kinds: {
			concept: { rail: '#8FB6E0', chipBg: '#182430', chipInk: '#B4D0EC' },
			number: { rail: '#B3A6E6', chipBg: '#221F33', chipInk: '#CFC6F1' },
			service: { rail: '#7FC3B7', chipBg: '#17282A', chipInk: '#A7DAD0' },
			system: { rail: '#9AA8E0', chipBg: '#1E2333', chipInk: '#C3CCEF' },
			technique: { rail: '#94C88A', chipBg: '#1B291A', chipInk: '#B7DEAF' },
			tradeoff: { rail: '#E0A0B6', chipBg: '#2C1F26', chipInk: '#EFC2D0' },
			pitfall: { rail: '#D6A868', chipBg: '#2A2417', chipInk: '#E6C48F' },
			protocol: { rail: '#CBA0DC', chipBg: '#251E2E', chipInk: '#E2C9EE' }
		}
	}
};

export function graphVars(theme: GraphTheme): string {
	const p = GRAPH_PALETTE[theme];
	const lines: string[] = [
		`--g-surface:${p.surface}`,
		`--g-ink:${p.ink}`,
		`--g-note:${p.note}`,
		`--g-hairline:${p.hairline}`,
		`--g-edge:${p.edge}`,
		`--g-edge-label-ink:${p.edgeLabelInk}`,
		`--g-pattern:${p.pattern}`,
		`--g-focus-ring:${p.focusRing}`,
		`--g-minimap-node:${p.minimapNode}`,
		`--g-minimap-mask:${p.minimapMask}`
	];
	for (const kind of NODE_KINDS) {
		const c = p.kinds[kind];
		lines.push(`--g-${kind}-rail:${c.rail}`);
		lines.push(`--g-${kind}-chip-bg:${c.chipBg}`);
		lines.push(`--g-${kind}-chip-ink:${c.chipInk}`);
	}
	for (const kind of EDGE_KINDS) lines.push(`--g-edge-${kind}:${p.edgeKinds[kind]}`);
	return lines.join(';');
}

export function xyflowVars(theme: GraphTheme): string {
	const p = GRAPH_PALETTE[theme];
	return [
		`--xy-edge-stroke:${p.edge}`,
		'--xy-edge-stroke-width:1.5',
		`--xy-background-color:${p.surface}`,
		`--xy-edge-label-background-color:${p.surface}`,
		`--xy-edge-label-color:${p.edgeLabelInk}`,
		`--xy-background-pattern-dots-color:${p.pattern}`,
		`--xy-minimap-background-color:${p.surface}`,
		`--xy-minimap-node-background-color:${p.minimapNode}`,
		`--xy-minimap-mask-background-color:${p.minimapMask}`,
		`--xy-controls-button-background-color:${p.surface}`,
		`--xy-controls-button-background-color-hover:${p.pattern}`,
		`--xy-controls-button-color:${p.ink}`,
		`--xy-controls-button-border-color:${p.hairline}`,
		'--xy-attribution-background-color:transparent',
		`color-scheme:${theme}`
	].join(';');
}

export function kindVars(kind: GraphNodeKind): string {
	return [
		`--g-rail:var(--g-${kind}-rail)`,
		`--g-chip-bg:var(--g-${kind}-chip-bg)`,
		`--g-chip-ink:var(--g-${kind}-chip-ink)`
	].join(';');
}

export function edgeKindColor(theme: GraphTheme, kind: GraphEdgeKind): string {
	return GRAPH_PALETTE[theme].edgeKinds[kind] ?? GRAPH_PALETTE[theme].edge;
}
