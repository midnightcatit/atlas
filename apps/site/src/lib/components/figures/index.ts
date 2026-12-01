import type { Component } from 'svelte';
import FullAdderExplorer from '$lib/components/viz/FullAdderExplorer.svelte';
import KarnaughMap from '$lib/components/viz/KarnaughMap.svelte';
import SequentialTiming from '$lib/components/viz/SequentialTiming.svelte';
import LatchSchematic from './LatchSchematic.svelte';
import FlipFlopSchematic from './FlipFlopSchematic.svelte';
import SynchronizerSchematic from './SynchronizerSchematic.svelte';
import StateMachineFigure from './StateMachineFigure.svelte';
import ClockBudget from './ClockBudget.svelte';

/**
 * The custom figures, keyed by the slug a deep dive writes as `:::figure[slug]`.
 * These are the real charts: hand-drawn SVG or interactive, in the site palette.
 * Mermaid stays for quick flow sketches; a figure here is the deliberate one.
 */
export const FIGURES: Record<string, Component> = {
	'full-adder': FullAdderExplorer,
	karnaugh: KarnaughMap,
	'flip-flop-timing': SequentialTiming,
	'latch-schematic': LatchSchematic,
	'flip-flop-schematic': FlipFlopSchematic,
	synchronizer: SynchronizerSchematic,
	'state-machine': StateMachineFigure,
	'clock-budget': ClockBudget,
};

export function figureFor(slug: string): Component | null {
	return FIGURES[slug] ?? null;
}
