import type { Component } from 'svelte';
import FullAdderExplorer from '$lib/components/viz/FullAdderExplorer.svelte';
import KarnaughMap from '$lib/components/viz/KarnaughMap.svelte';
import SequentialTiming from '$lib/components/viz/SequentialTiming.svelte';
import LatchSchematic from './LatchSchematic.svelte';
import FlipFlopSchematic from './FlipFlopSchematic.svelte';
import SynchronizerSchematic from './SynchronizerSchematic.svelte';
import StateMachineFigure from './StateMachineFigure.svelte';
import ClockBudget from './ClockBudget.svelte';
import RippleCarrySchematic from './RippleCarrySchematic.svelte';
import MuxSchematic from './MuxSchematic.svelte';
import TwosComplementFigure from './TwosComplementFigure.svelte';
import FixedPointFigure from './FixedPointFigure.svelte';
import AdderDelayChart from './AdderDelayChart.svelte';
import ArrayMultiplierSchematic from './ArrayMultiplierSchematic.svelte';
import IsaEncodingFigure from './IsaEncodingFigure.svelte';
import ProgrammersModelFigure from './ProgrammersModelFigure.svelte';
import AddressingModesFigure from './AddressingModesFigure.svelte';
import InstructionMixFigure from './InstructionMixFigure.svelte';
import PipelineDiagram from './PipelineDiagram.svelte';
import PipelineExplorer from './PipelineExplorer.svelte';
import PipelineDepthChart from './PipelineDepthChart.svelte';
import BranchPredictor from './BranchPredictor.svelte';
import MemoryHierarchyFigure from './MemoryHierarchyFigure.svelte';
import CacheGeometryFigure from './CacheGeometryFigure.svelte';
import CacheSimulator from './CacheSimulator.svelte';
import LocalityChart from './LocalityChart.svelte';
import AddressTranslationFigure from './AddressTranslationFigure.svelte';
import PageWalkFigure from './PageWalkFigure.svelte';
import TlbCoverageChart from './TlbCoverageChart.svelte';
import PageTableExplorer from './PageTableExplorer.svelte';
import IoLatencyChart from './IoLatencyChart.svelte';
import IoPathFigure from './IoPathFigure.svelte';
import DmaSchematic from './DmaSchematic.svelte';
import InterruptVsPollingFigure from './InterruptVsPollingFigure.svelte';
import DistributionTails from './DistributionTails.svelte';
import RandomWalkPaths from './RandomWalkPaths.svelte';
import MarkovChainFigure from './MarkovChainFigure.svelte';
import McConvergence from './McConvergence.svelte';
import Ieee754Layout from './Ieee754Layout.svelte';
import FloatGaps from './FloatGaps.svelte';
import CancellationError from './CancellationError.svelte';
import KahanError from './KahanError.svelte';
import OrderBookLadder from './OrderBookLadder.svelte';
import SpreadChart from './SpreadChart.svelte';
import OrderBookFlow from './OrderBookFlow.svelte';
import PriceImpact from './PriceImpact.svelte';
import MatchingEngineFlow from './MatchingEngineFlow.svelte';
import FifoVsProrata from './FifoVsProrata.svelte';
import TradeLifecycle from './TradeLifecycle.svelte';
import ProtocolLatency from './ProtocolLatency.svelte';
import BacktestLoop from './BacktestLoop.svelte';
import EquityCurve from './EquityCurve.svelte';
import LossDistribution from './LossDistribution.svelte';
import RiskCheckPath from './RiskCheckPath.svelte';

/**
 * The custom figures, keyed by the slug a deep dive writes as `:::figure[slug]`.
 * These are the real charts: hand-drawn SVG or layerchart, in the site palette.
 * Mermaid stays for the occasional quick sketch; a figure here is the deliberate
 * one, and the default. Add a new figure by dropping a component here and using
 * its slug in the content.
 */
export const FIGURES: Record<string, Component> = {
	// module 00
	'full-adder': FullAdderExplorer,
	'ripple-carry': RippleCarrySchematic,
	// module 01
	karnaugh: KarnaughMap,
	mux: MuxSchematic,
	// module 02
	'flip-flop-timing': SequentialTiming,
	'latch-schematic': LatchSchematic,
	'flip-flop-schematic': FlipFlopSchematic,
	synchronizer: SynchronizerSchematic,
	'state-machine': StateMachineFigure,
	'clock-budget': ClockBudget,
	// module 03
	'twos-complement': TwosComplementFigure,
	'fixed-point': FixedPointFigure,
	'adder-delay': AdderDelayChart,
	'array-multiplier': ArrayMultiplierSchematic,
	// module 04
	'isa-encoding': IsaEncodingFigure,
	'programmers-model': ProgrammersModelFigure,
	'addressing-modes': AddressingModesFigure,
	'instruction-mix': InstructionMixFigure,
	// module 05
	'pipeline-diagram': PipelineDiagram,
	'pipeline-explorer': PipelineExplorer,
	'pipeline-depth': PipelineDepthChart,
	'branch-predictor': BranchPredictor,
	// module 06
	'memory-hierarchy': MemoryHierarchyFigure,
	'cache-geometry': CacheGeometryFigure,
	'cache-simulator': CacheSimulator,
	locality: LocalityChart,
	// module 07
	'address-translation': AddressTranslationFigure,
	'page-walk': PageWalkFigure,
	'tlb-coverage': TlbCoverageChart,
	'page-table-explorer': PageTableExplorer,
	// module 08
	'io-latency': IoLatencyChart,
	'io-path': IoPathFigure,
	dma: DmaSchematic,
	'interrupt-vs-polling': InterruptVsPollingFigure,
	// module 21
	'distribution-tails': DistributionTails,
	'random-walk-paths': RandomWalkPaths,
	'markov-chain': MarkovChainFigure,
	'mc-convergence': McConvergence,
	// module 22
	'ieee754-layout': Ieee754Layout,
	'float-gaps': FloatGaps,
	'cancellation-error': CancellationError,
	'kahan-error': KahanError,
	// module 23
	'order-book-ladder': OrderBookLadder,
	'spread-chart': SpreadChart,
	'order-book-flow': OrderBookFlow,
	'price-impact': PriceImpact,
	// module 24
	'matching-engine-flow': MatchingEngineFlow,
	'fifo-vs-prorata': FifoVsProrata,
	'trade-lifecycle': TradeLifecycle,
	'protocol-latency': ProtocolLatency,
	// module 25
	'backtest-loop': BacktestLoop,
	'equity-curve': EquityCurve,
	'loss-distribution': LossDistribution,
	'risk-check-path': RiskCheckPath,
};

export function figureFor(slug: string): Component | null {
	return FIGURES[slug] ?? null;
}
