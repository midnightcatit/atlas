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
import BigOGrowth from './BigOGrowth.svelte';
import SpeedOfLight from './SpeedOfLight.svelte';
import LatencyLadder from './LatencyLadder.svelte';
import ProcessAddressSpaceFigure from './ProcessAddressSpaceFigure.svelte';
import SyscallPathFigure from './SyscallPathFigure.svelte';
import SchedulerTimelineFigure from './SchedulerTimelineFigure.svelte';
import SyscallCostChart from './SyscallCostChart.svelte';
import HappensBeforeFigure from './HappensBeforeFigure.svelte';
import MemoryOrderingFigure from './MemoryOrderingFigure.svelte';
import AtomicCostChart from './AtomicCostChart.svelte';
import MemoryLifetimeFigure from './MemoryLifetimeFigure.svelte';
import OwnershipMoveFigure from './OwnershipMoveFigure.svelte';
import UbTaxonomyFigure from './UbTaxonomyFigure.svelte';
import PacketEncapsulationFigure from './PacketEncapsulationFigure.svelte';
import TcpHandshakeFigure from './TcpHandshakeFigure.svelte';
import SocketLifecycleFigure from './SocketLifecycleFigure.svelte';
import NetworkLatencyChart from './NetworkLatencyChart.svelte';
import KernelReceivePathFigure from './KernelReceivePathFigure.svelte';
import CopyCountChart from './CopyCountChart.svelte';
import BypassSpectrumFigure from './BypassSpectrumFigure.svelte';
import CompilerPipelineFigure from './CompilerPipelineFigure.svelte';
import PassEffectsFigure from './PassEffectsFigure.svelte';
import LinkingFigure from './LinkingFigure.svelte';
import PerfWorkflowFigure from './PerfWorkflowFigure.svelte';
import StrideEffectsChart from './StrideEffectsChart.svelte';
import FalseSharingFigure from './FalseSharingFigure.svelte';
import SimdSpeedupChart from './SimdSpeedupChart.svelte';
import AmdahlFigure from './AmdahlFigure.svelte';
import TailLatencyChart from './TailLatencyChart.svelte';
import ClockSourcesFigure from './ClockSourcesFigure.svelte';
import LatencyHistogram from './LatencyHistogram.svelte';
import PercentileCurve from './PercentileCurve.svelte';
import MeasurementLoop from './MeasurementLoop.svelte';
import RingBufferSchematic from './RingBufferSchematic.svelte';
import SpscSequenceFigure from './SpscSequenceFigure.svelte';
import FalseSharingSchematic from './FalseSharingSchematic.svelte';
import ThroughputCompare from './ThroughputCompare.svelte';
import SpscRingExplorer from './SpscRingExplorer.svelte';
import NumaTopologyFigure from './NumaTopologyFigure.svelte';
import FirstTouchFigure from './FirstTouchFigure.svelte';
import NumaLatencyChart from './NumaLatencyChart.svelte';
import MemoryPoolFigure from './MemoryPoolFigure.svelte';
import FirstTouchPlacementFigure from './FirstTouchPlacementFigure.svelte';
import AcceleratorTaxonomyFigure from './AcceleratorTaxonomyFigure.svelte';
import FpgaPipelineFigure from './FpgaPipelineFigure.svelte';
import BatchLatencyChart from './BatchLatencyChart.svelte';
import DeviceTimeline from './DeviceTimeline.svelte';
import BatchTradeoffFigure from './BatchTradeoffFigure.svelte';
import TradingPathFigure from './TradingPathFigure.svelte';
import FeedPipelineFigure from './FeedPipelineFigure.svelte';
import StageBudgetChart from './StageBudgetChart.svelte';
import SequenceGap from './SequenceGap.svelte';
import SequencerExplorer from './SequencerExplorer.svelte';
import DistributionTails from './DistributionTails.svelte';
import RandomWalkPaths from './RandomWalkPaths.svelte';
import MarkovChainFigure from './MarkovChainFigure.svelte';
import McConvergence from './McConvergence.svelte';
import Ieee754Layout from './Ieee754Layout.svelte';
import FloatGaps from './FloatGaps.svelte';
import CancellationError from './CancellationError.svelte';
import KahanError from './KahanError.svelte';
import RootFinderFigure from './RootFinderFigure.svelte';
import OrderBookLadder from './OrderBookLadder.svelte';
import BookBuilderFigure from './BookBuilderFigure.svelte';
import SpreadChart from './SpreadChart.svelte';
import OrderBookFlow from './OrderBookFlow.svelte';
import PriceImpact from './PriceImpact.svelte';
import MatchingEngineFlow from './MatchingEngineFlow.svelte';
import FifoVsProrata from './FifoVsProrata.svelte';
import TradeLifecycle from './TradeLifecycle.svelte';
import ProtocolLatency from './ProtocolLatency.svelte';
import CrossingTheBookFigure from './CrossingTheBookFigure.svelte';
import BacktestLoop from './BacktestLoop.svelte';
import EquityCurve from './EquityCurve.svelte';
import LossDistribution from './LossDistribution.svelte';
import RiskCheckPath from './RiskCheckPath.svelte';
import ModulationChainFigure from './ModulationChainFigure.svelte';
import SinePhaseFigure from './SinePhaseFigure.svelte';
import QamConstellationFigure from './QamConstellationFigure.svelte';
import ShannonCapacityChart from './ShannonCapacityChart.svelte';
import EthernetFrameFigure from './EthernetFrameFigure.svelte';
import LineCodingFigure from './LineCodingFigure.svelte';
import EthernetSpeedsChart from './EthernetSpeedsChart.svelte';
import EthernetLatencyChart from './EthernetLatencyChart.svelte';
import CsmaCaFigure from './CsmaCaFigure.svelte';
import WifiTimelineFigure from './WifiTimelineFigure.svelte';
import WifiChannelsChart from './WifiChannelsChart.svelte';
import WifiContentionChart from './WifiContentionChart.svelte';
import BluetoothTopologyFigure from './BluetoothTopologyFigure.svelte';
import BleConnectionIntervalFigure from './BleConnectionIntervalFigure.svelte';
import BleEventsChart from './BleEventsChart.svelte';
import BlePhyRatesChart from './BlePhyRatesChart.svelte';
import RanArchitectureFigure from './RanArchitectureFigure.svelte';
import HandoverFigure from './HandoverFigure.svelte';
import ResourceGridFigure from './ResourceGridFigure.svelte';
import CellularLatencyChart from './CellularLatencyChart.svelte';
import GnssSegmentsFigure from './GnssSegmentsFigure.svelte';
import PseudorangeTimingFigure from './PseudorangeTimingFigure.svelte';
import GpsTrilaterationFigure from './GpsTrilaterationFigure.svelte';
import GnssAccuracyChart from './GnssAccuracyChart.svelte';
import HashTableFigure from './HashTableFigure.svelte';
import TreeBalanceFigure from './TreeBalanceFigure.svelte';
import GraphSearchFigure from './GraphSearchFigure.svelte';
import StructureCostsChart from './StructureCostsChart.svelte';
import LatencyVsNChart from './LatencyVsNChart.svelte';
import GrowthClassesChart from './GrowthClassesChart.svelte';
import AmortizedArrayChart from './AmortizedArrayChart.svelte';
import ModuleDependencyFigure from './ModuleDependencyFigure.svelte';
import CouplingCohesionFigure from './CouplingCohesionFigure.svelte';
import DesignStateMachineFigure from './DesignStateMachineFigure.svelte';
import TestPyramidFigure from './TestPyramidFigure.svelte';
import CoverageCurveChart from './CoverageCurveChart.svelte';
import PropertyFlowFigure from './PropertyFlowFigure.svelte';
import GitDagFigure from './GitDagFigure.svelte';
import BuildPipelineFigure from './BuildPipelineFigure.svelte';
import SemverRulesFigure from './SemverRulesFigure.svelte';
import QueryPlanFigure from './QueryPlanFigure.svelte';
import BtreePage from './BtreePage.svelte';
import IndexCostChart from './IndexCostChart.svelte';
import StorageFamiliesFigure from './StorageFamiliesFigure.svelte';
import ReplicationTopologyFigure from './ReplicationTopologyFigure.svelte';
import RaftElectionFigure from './RaftElectionFigure.svelte';
import QuorumBars from './QuorumBars.svelte';
import HashingRingFigure from './HashingRingFigure.svelte';
import TlsHandshakeFigure from './TlsHandshakeFigure.svelte';
import BlockCipherRound from './BlockCipherRound.svelte';
import HashAttackCost from './HashAttackCost.svelte';
import KeyExchangeFigure from './KeyExchangeFigure.svelte';
import HttpRequestPathFigure from './HttpRequestPathFigure.svelte';
import HttpVersionsChart from './HttpVersionsChart.svelte';
import RestVsRpcFigure from './RestVsRpcFigure.svelte';
import StatusCodesFigure from './StatusCodesFigure.svelte';
import DeployPipelineFigure from './DeployPipelineFigure.svelte';
import GoldenSignalsFigure from './GoldenSignalsFigure.svelte';
import SloErrorBudget from './SloErrorBudget.svelte';
import CanaryRollout from './CanaryRollout.svelte';
import RegionTopologyFigure from './RegionTopologyFigure.svelte';
import ZoneFailureCurve from './ZoneFailureCurve.svelte';
import ProvisionTimeline from './ProvisionTimeline.svelte';
import SharedResponsibilityFigure from './SharedResponsibilityFigure.svelte';
import ComputeShapesFigure from './ComputeShapesFigure.svelte';
import ComputeCostCurve from './ComputeCostCurve.svelte';
import IsolationLayersFigure from './IsolationLayersFigure.svelte';
import ColdStartLatency from './ColdStartLatency.svelte';
import StoragePrimitivesFigure from './StoragePrimitivesFigure.svelte';
import TierCostCurve from './TierCostCurve.svelte';
import DurabilityNines from './DurabilityNines.svelte';
import ObjectVsBlockRace from './ObjectVsBlockRace.svelte';
import VpcTopologyFigure from './VpcTopologyFigure.svelte';
import RequestHops from './RequestHops.svelte';
import NetworkHopLatency from './NetworkHopLatency.svelte';
import RegionalRace from './RegionalRace.svelte';
import StoreSelectionFigure from './StoreSelectionFigure.svelte';
import StoreLatency from './StoreLatency.svelte';
import WritePath from './WritePath.svelte';
import ScaleCurve from './ScaleCurve.svelte';
import QueueVsLog from './QueueVsLog.svelte';
import DeliverySemantics from './DeliverySemantics.svelte';
import StreamPartitions from './StreamPartitions.svelte';
import Backpressure from './Backpressure.svelte';
import AuthnAuthz from './AuthnAuthz.svelte';
import PolicyEvaluator from './PolicyEvaluator.svelte';
import LeastPrivilege from './LeastPrivilege.svelte';
import SecretRotation from './SecretRotation.svelte';
import CardinalityCost from './CardinalityCost.svelte';
import ThreePillars from './ThreePillars.svelte';
import TraceWaterfall from './TraceWaterfall.svelte';
import BurnRateAlert from './BurnRateAlert.svelte';
import RedundancyLadder from './RedundancyLadder.svelte';
import RpoRto from './RpoRto.svelte';
import FailoverTimeline from './FailoverTimeline.svelte';
import Backup321 from './Backup321.svelte';
import CostStack from './CostStack.svelte';
import EgressModel from './EgressModel.svelte';
import IdleCost from './IdleCost.svelte';
import PricingCrossover from './PricingCrossover.svelte';
import CapExplorer from './CapExplorer.svelte';
import LatencyThroughputRace from './LatencyThroughputRace.svelte';
import QueueingTail from './QueueingTail.svelte';
import ConsistencyLadder from './ConsistencyLadder.svelte';
import AbstractionStack from './AbstractionStack.svelte';
import LayerCostBudget from './LayerCostBudget.svelte';
import RecurringPatterns from './RecurringPatterns.svelte';
import MethodStepper from './MethodStepper.svelte';
import SandboxFigure from './SandboxFigure.svelte';
import TraceMapFigure from './TraceMapFigure.svelte';
import EstimateStorage from './EstimateStorage.svelte';
import RequirementsToDesign from './RequirementsToDesign.svelte';
import MasterPipeline from './MasterPipeline.svelte';
import PipelineTimeline from './PipelineTimeline.svelte';
import LatencyBudget from './LatencyBudget.svelte';
import DiskSchedulingFigure from './DiskSchedulingFigure.svelte';
import SyscallCostFigure from './SyscallCostFigure.svelte';
import StoreBufferFigure from './StoreBufferFigure.svelte';
import LifetimeFigure from './LifetimeFigure.svelte';
import HeaderTaxFigure from './HeaderTaxFigure.svelte';
import BatchPollFigure from './BatchPollFigure.svelte';
import ConstantFoldFigure from './ConstantFoldFigure.svelte';

/**
 * The custom figures, keyed by the slug a deep dive writes as `:::figure[slug]`.
 * These are the real charts: hand-drawn SVG or layerchart, in the site palette.
 * Mermaid stays for the occasional quick sketch; a figure here is the deliberate
 * one, and the default. Add a new figure by dropping a component here and using
 * its slug in the content.
 */
import BacktestCostSandbox from './BacktestCostSandbox.svelte';
import ConstellationSandbox from './ConstellationSandbox.svelte';
import FrameLatencySandbox from './FrameLatencySandbox.svelte';
import WifiBackoff from './WifiBackoff.svelte';
import BleIntervalSandbox from './BleIntervalSandbox.svelte';
import CellularRoundTripCurve from './CellularRoundTripCurve.svelte';
import GnssAccuracySandbox from './GnssAccuracySandbox.svelte';
import StructureGrowthCurve from './StructureGrowthCurve.svelte';

import OrderLifecycle from './OrderLifecycle.svelte';
import ParserExplorer from './ParserExplorer.svelte';
import GitObjectHasher from './GitObjectHasher.svelte';
import IndexPlannerFigure from './IndexPlannerFigure.svelte';
import QuorumSandbox from './QuorumSandbox.svelte';
import AvalancheFigure from './AvalancheFigure.svelte';
import HttpIdempotencyFigure from './HttpIdempotencyFigure.svelte';
import SloBudgetFigure from './SloBudgetFigure.svelte';
import CompilerRuntimeBoundary from './CompilerRuntimeBoundary.svelte';
import XlaGraphFusion from './XlaGraphFusion.svelte';
import PjrtLayers from './PjrtLayers.svelte';
import BufferLifetime from './BufferLifetime.svelte';
import ExecutionAndShapes from './ExecutionAndShapes.svelte';
import ShardingCollectives from './ShardingCollectives.svelte';
import TpuVsGpu from './TpuVsGpu.svelte';
import TfrtLayers from './TfrtLayers.svelte';
import CountersAndPercentiles from './CountersAndPercentiles.svelte';
import LoadVersusThroughput from './LoadVersusThroughput.svelte';
import ClaimsToConcepts from './ClaimsToConcepts.svelte';
import BuildAndMirror from './BuildAndMirror.svelte';
import TheStackLayers from './TheStackLayers.svelte';
import RuntimeStackMap from './RuntimeStackMap.svelte';
import InterviewAnswerArc from './InterviewAnswerArc.svelte';
import BuildCache from './BuildCache.svelte';
import OrderPipeline from './OrderPipeline.svelte';
import OrderMemory from './OrderMemory.svelte';
import OrderPjrt from './OrderPjrt.svelte';
import WireHalfAdder from './WireHalfAdder.svelte';
import WireFullAdder from './WireFullAdder.svelte';
import WireRingBuffer from './WireRingBuffer.svelte';
import SpotBacktest from './SpotBacktest.svelte';
import SpotFalseSharing from './SpotFalseSharing.svelte';
import SpotClone from './SpotClone.svelte';
import SpotTier from './SpotTier.svelte';
import StructureArrayFigure from './StructureArrayFigure.svelte';
import StructureListFigure from './StructureListFigure.svelte';
import StructureHashFigure from './StructureHashFigure.svelte';
import SortBubbleFigure from '$lib/components/interactive/algo/SortBubbleFigure.svelte';
import SortInsertionFigure from '$lib/components/interactive/algo/SortInsertionFigure.svelte';
import SortSelectionFigure from '$lib/components/interactive/algo/SortSelectionFigure.svelte';
import SortShellFigure from '$lib/components/interactive/algo/SortShellFigure.svelte';
import SortMergeFigure from '$lib/components/interactive/algo/SortMergeFigure.svelte';
import SortQuickFigure from '$lib/components/interactive/algo/SortQuickFigure.svelte';
import SortHeapFigure from '$lib/components/interactive/algo/SortHeapFigure.svelte';
import SortCountingFigure from '$lib/components/interactive/algo/SortCountingFigure.svelte';
import SortRadixFigure from '$lib/components/interactive/algo/SortRadixFigure.svelte';
import SortBucketFigure from '$lib/components/interactive/algo/SortBucketFigure.svelte';
import SearchBinaryFigure from '$lib/components/interactive/algo/SearchBinaryFigure.svelte';
import SearchLowerBoundFigure from '$lib/components/interactive/algo/SearchLowerBoundFigure.svelte';
import SearchUpperBoundFigure from '$lib/components/interactive/algo/SearchUpperBoundFigure.svelte';
import SearchRotatedFigure from '$lib/components/interactive/algo/SearchRotatedFigure.svelte';
import SearchInterpolationFigure from '$lib/components/interactive/algo/SearchInterpolationFigure.svelte';
import SearchExponentialFigure from '$lib/components/interactive/algo/SearchExponentialFigure.svelte';
import ContainerStackFigure from './ContainerStackFigure.svelte';
import ContainerQueueFigure from './ContainerQueueFigure.svelte';
import ContainerDequeFigure from './ContainerDequeFigure.svelte';
import ContainerHeapFigure from './ContainerHeapFigure.svelte';
import ContainerPriorityQueueFigure from './ContainerPriorityQueueFigure.svelte';
import TreeBstFigure from './TreeBstFigure.svelte';
import TreeAvlFigure from './TreeAvlFigure.svelte';
import TreeRedBlackFigure from './TreeRedBlackFigure.svelte';
import TreeBtreeFigure from './TreeBtreeFigure.svelte';
import GraphBuilderFigure from './GraphBuilderFigure.svelte';
import PathfinderFigure from './PathfinderFigure.svelte';
export const FIGURES: Record<string, Component> = {
	// module 06
	'full-adder': FullAdderExplorer,
	'ripple-carry': RippleCarrySchematic,
	'wire-half-adder': WireHalfAdder,
	// module 07
	karnaugh: KarnaughMap,
	mux: MuxSchematic,
	// module 08
	'flip-flop-timing': SequentialTiming,
	'latch-schematic': LatchSchematic,
	'flip-flop-schematic': FlipFlopSchematic,
	synchronizer: SynchronizerSchematic,
	'state-machine': StateMachineFigure,
	'clock-budget': ClockBudget,
	// module 09
	'twos-complement': TwosComplementFigure,
	'fixed-point': FixedPointFigure,
	'adder-delay': AdderDelayChart,
	'array-multiplier': ArrayMultiplierSchematic,
	'wire-full-adder': WireFullAdder,
	// module 10
	'isa-encoding': IsaEncodingFigure,
	'programmers-model': ProgrammersModelFigure,
	'addressing-modes': AddressingModesFigure,
	'instruction-mix': InstructionMixFigure,
	// module 11
	'pipeline-diagram': PipelineDiagram,
	'pipeline-explorer': PipelineExplorer,
	'pipeline-depth': PipelineDepthChart,
	'branch-predictor': BranchPredictor,
	// module 12
	'memory-hierarchy': MemoryHierarchyFigure,
	'cache-geometry': CacheGeometryFigure,
	'cache-simulator': CacheSimulator,
	'cache-sandbox': SandboxFigure,
	locality: LocalityChart,
	// module 13
	'address-translation': AddressTranslationFigure,
	'page-walk': PageWalkFigure,
	'tlb-coverage': TlbCoverageChart,
	'page-table-explorer': PageTableExplorer,
	// module 14
	'io-latency': IoLatencyChart,
	'io-path': IoPathFigure,
	dma: DmaSchematic,
	'interrupt-vs-polling': InterruptVsPollingFigure,
	'disk-scheduling': DiskSchedulingFigure,
	// module 15
	'process-address-space': ProcessAddressSpaceFigure,
	'syscall-path': SyscallPathFigure,
	'scheduler-timeline': SchedulerTimelineFigure,
	'syscall-cost': SyscallCostChart,
	'syscall-slowdown': SyscallCostFigure,
	// module 16
	'happens-before': HappensBeforeFigure,
	'memory-ordering': MemoryOrderingFigure,
	'atomic-cost': AtomicCostChart,
	'store-buffer': StoreBufferFigure,
	// module 17
	'memory-lifetime': MemoryLifetimeFigure,
	'ownership-move': OwnershipMoveFigure,
	'ub-taxonomy': UbTaxonomyFigure,
	'lifetime-arena': LifetimeFigure,
	// module 18
	'packet-encapsulation': PacketEncapsulationFigure,
	'tcp-handshake': TcpHandshakeFigure,
	'socket-lifecycle': SocketLifecycleFigure,
	'network-latency': NetworkLatencyChart,
	'header-tax': HeaderTaxFigure,
	// module 19
	'kernel-receive-path': KernelReceivePathFigure,
	'copy-count': CopyCountChart,
	'bypass-spectrum': BypassSpectrumFigure,
	'batch-poll': BatchPollFigure,
	// module 20
	'compiler-pipeline': CompilerPipelineFigure,
	'pass-effects': PassEffectsFigure,
	linking: LinkingFigure,
	'constant-fold': ConstantFoldFigure,
	// module 21
	'perf-workflow': PerfWorkflowFigure,
	'stride-effects': StrideEffectsChart,
	'false-sharing': FalseSharingFigure,
	'simd-speedup': SimdSpeedupChart,
	'amdahl-speedup': AmdahlFigure,
	'tail-latency': TailLatencyChart,
	// module 22
	'clock-sources': ClockSourcesFigure,
	'latency-histogram': LatencyHistogram,
	'percentile-curve': PercentileCurve,
	'percentile-trace': TraceMapFigure,
	'measurement-loop': MeasurementLoop,
	// module 23
	'ring-buffer': RingBufferSchematic,
	'spsc-sequence': SpscSequenceFigure,
	'throughput-compare': ThroughputCompare,
	'spsc-ring-explorer': SpscRingExplorer,
	'wire-ring-buffer': WireRingBuffer,
	// module 24
	'numa-topology': NumaTopologyFigure,
	'first-touch': FirstTouchFigure,
	'numa-latency': NumaLatencyChart,
	'memory-pool': MemoryPoolFigure,
	'first-touch-placement': FirstTouchPlacementFigure,
	// module 25
	'accelerator-taxonomy': AcceleratorTaxonomyFigure,
	'fpga-pipeline': FpgaPipelineFigure,
	'batch-latency': BatchLatencyChart,
	'device-timeline': DeviceTimeline,
	'batch-tradeoff': BatchTradeoffFigure,
	// module 26
	'trading-path': TradingPathFigure,
	'feed-pipeline': FeedPipelineFigure,
	'stage-budget': StageBudgetChart,
	'sequence-gap': SequenceGap,
	'sequencer-gaps': SequencerExplorer,
	// module 27
	'distribution-tails': DistributionTails,
	'random-walk-paths': RandomWalkPaths,
	'markov-chain': MarkovChainFigure,
	'mc-convergence': McConvergence,
	// module 28
	'ieee754-layout': Ieee754Layout,
	'float-gaps': FloatGaps,
	'cancellation-error': CancellationError,
	'kahan-error': KahanError,
	'root-finder-race': RootFinderFigure,
	// module 29
	'order-book-ladder': OrderBookLadder,
	'book-builder': BookBuilderFigure,
	'spread-chart': SpreadChart,
	'order-book-flow': OrderBookFlow,
	'price-impact': PriceImpact,
	// module 30
	'matching-engine-flow': MatchingEngineFlow,
	'fifo-vs-prorata': FifoVsProrata,
	'trade-lifecycle': TradeLifecycle,
	'protocol-latency': ProtocolLatency,
	'crossing-the-book': CrossingTheBookFigure,
	// module 31
	'backtest-loop': BacktestLoop,
	'equity-curve': EquityCurve,
	'loss-distribution': LossDistribution,
	'risk-check-path': RiskCheckPath,
	// module 32
	'modulation-chain': ModulationChainFigure,
	'sine-phase': SinePhaseFigure,
	'qam-constellation': QamConstellationFigure,
	'shannon-capacity': ShannonCapacityChart,
	// module 33
	'ethernet-frame': EthernetFrameFigure,
	'line-coding': LineCodingFigure,
	'ethernet-speeds': EthernetSpeedsChart,
	'ethernet-latency': EthernetLatencyChart,
	// module 34
	'csma-ca': CsmaCaFigure,
	'wifi-timeline': WifiTimelineFigure,
	'wifi-channels': WifiChannelsChart,
	'wifi-contention': WifiContentionChart,
	// module 35
	'bluetooth-topology': BluetoothTopologyFigure,
	'ble-connection-interval': BleConnectionIntervalFigure,
	'ble-events': BleEventsChart,
	'ble-phy-rates': BlePhyRatesChart,
	// module 36
	'ran-architecture': RanArchitectureFigure,
	'handover': HandoverFigure,
	'resource-grid': ResourceGridFigure,
	'cellular-latency': CellularLatencyChart,
	// module 37
	'gnss-segments': GnssSegmentsFigure,
	'pseudorange-timing': PseudorangeTimingFigure,
	'gps-trilateration': GpsTrilaterationFigure,
	'gnss-accuracy': GnssAccuracyChart,
	// module 38
	'hash-table': HashTableFigure,
	'tree-balance': TreeBalanceFigure,
	'graph-search': GraphSearchFigure,
	'structure-costs': StructureCostsChart,
	// module 43
	'latency-vs-n': LatencyVsNChart,
	'growth-classes': GrowthClassesChart,
	'amortized-array': AmortizedArrayChart,
	// module 44
	'module-dependency': ModuleDependencyFigure,
	'coupling-cohesion': CouplingCohesionFigure,
	'design-state-machine': DesignStateMachineFigure,
	// module 45
	'test-pyramid': TestPyramidFigure,
	'coverage-curve': CoverageCurveChart,
	'property-flow': PropertyFlowFigure,
	// module 46
	'git-dag': GitDagFigure,
	'build-pipeline': BuildPipelineFigure,
	'semver-rules': SemverRulesFigure,
	// module 47
	'query-plan': QueryPlanFigure,
	'btree-page': BtreePage,
	'index-cost': IndexCostChart,
	'storage-families': StorageFamiliesFigure,
	// module 48
	'replication-topology': ReplicationTopologyFigure,
	'raft-election': RaftElectionFigure,
	'quorum-bars': QuorumBars,
	'hashing-ring': HashingRingFigure,
	// module 49
	'tls-handshake': TlsHandshakeFigure,
	'block-cipher-round': BlockCipherRound,
	'hash-attack-cost': HashAttackCost,
	'key-exchange': KeyExchangeFigure,
	// module 50
	'http-request-path': HttpRequestPathFigure,
	'http-versions': HttpVersionsChart,
	'rest-vs-rpc': RestVsRpcFigure,
	'status-codes': StatusCodesFigure,
	// module 51
	'deploy-pipeline': DeployPipelineFigure,
	'golden-signals': GoldenSignalsFigure,
	'slo-error-budget': SloErrorBudget,
	'canary-rollout': CanaryRollout,
	// module 52
	'region-topology': RegionTopologyFigure,
	'zone-failure-curve': ZoneFailureCurve,
	'provision-timeline': ProvisionTimeline,
	'shared-responsibility': SharedResponsibilityFigure,
	// module 53
	'compute-shapes': ComputeShapesFigure,
	'compute-cost-curve': ComputeCostCurve,
	'isolation-layers': IsolationLayersFigure,
	'cold-start-latency': ColdStartLatency,
	// module 54
	'storage-primitives': StoragePrimitivesFigure,
	'tier-cost-curve': TierCostCurve,
	'durability-nines': DurabilityNines,
	'object-vs-block-race': ObjectVsBlockRace,
	// module 55
	'vpc-topology': VpcTopologyFigure,
	'request-hops': RequestHops,
	'network-hop-latency': NetworkHopLatency,
	'regional-race': RegionalRace,
	// module 56
	'store-selection': StoreSelectionFigure,
	'store-latency': StoreLatency,
	'write-path': WritePath,
	'scale-curve': ScaleCurve,
	// module 57
	'queue-vs-log': QueueVsLog,
	'delivery-semantics': DeliverySemantics,
	'stream-partitions': StreamPartitions,
	backpressure: Backpressure,
	// module 58
	'authn-authz': AuthnAuthz,
	'policy-evaluator': PolicyEvaluator,
	'least-privilege': LeastPrivilege,
	'secret-rotation': SecretRotation,
	// module 59
	'cardinality-cost': CardinalityCost,
	'three-pillars': ThreePillars,
	'trace-waterfall': TraceWaterfall,
	'burn-rate-alert': BurnRateAlert,
	// module 60
	'redundancy-ladder': RedundancyLadder,
	'rpo-rto': RpoRto,
	'failover-timeline': FailoverTimeline,
	'backup-3-2-1': Backup321,
	// module 61
	'cost-stack': CostStack,
	'egress-model': EgressModel,
	'idle-cost': IdleCost,
	'pricing-crossover': PricingCrossover,
	// foundations of the field
	'big-o-growth': BigOGrowth,
	'speed-of-light': SpeedOfLight,
	'latency-ladder': LatencyLadder,
	// module 63
	'cap-explorer': CapExplorer,
	'latency-throughput-race': LatencyThroughputRace,
	'queueing-tail': QueueingTail,
	'consistency-ladder': ConsistencyLadder,
	// module 64
	'abstraction-stack': AbstractionStack,
	'layer-cost-budget': LayerCostBudget,
	'recurring-patterns': RecurringPatterns,
	// module 65
	'method-stepper': MethodStepper,
	'estimate-storage': EstimateStorage,
	'requirements-to-design': RequirementsToDesign,
	// module 66
	'master-pipeline': MasterPipeline,
	'pipeline-timeline': PipelineTimeline,
	'latency-budget': LatencyBudget,

	// figures/c
	'backtest-cost': BacktestCostSandbox,
	'constellation-sandbox': ConstellationSandbox,
	'frame-latency-sandbox': FrameLatencySandbox,
	'wifi-backoff': WifiBackoff,
	'ble-interval-sandbox': BleIntervalSandbox,
	'cellular-round-trip': CellularRoundTripCurve,
	'gnss-accuracy-sandbox': GnssAccuracySandbox,
	'structure-growth': StructureGrowthCurve,
	// figures/d
	'order-lifecycle': OrderLifecycle,
	'parser-fuzz': ParserExplorer,
	'git-object-hash': GitObjectHasher,
	'index-planner': IndexPlannerFigure,
	'raft-quorum': QuorumSandbox,
	avalanche: AvalancheFigure,
	'http-idempotency': HttpIdempotencyFigure,
	'slo-budget': SloBudgetFigure,

	// module 67 (the overview)
	'runtime-stack-map': RuntimeStackMap,
	// module 68
	'compiler-runtime-boundary': CompilerRuntimeBoundary,
	// module 69
	'xla-graph-fusion': XlaGraphFusion,
	// module 70
	'pjrt-layers': PjrtLayers,
	// module 71
	'buffer-lifetime': BufferLifetime,
	// module 72
	'execution-and-shapes': ExecutionAndShapes,
	// module 73
	'sharding-collectives': ShardingCollectives,
	// module 74
	'tpu-vs-gpu': TpuVsGpu,
	// module 75
	'tfrt-layers': TfrtLayers,
	// module 76
	'counters-and-percentiles': CountersAndPercentiles,
	// module 77
	'load-versus-throughput': LoadVersusThroughput,
	// module 78
	'claims-to-concepts': ClaimsToConcepts,
	// module 79
	'build-and-mirror': BuildAndMirror,
	// module 80
	'the-stack-layers': TheStackLayers,
	// module 81 (the drill)
	'interview-answer-arc': InterviewAnswerArc,
	// build-your-own exercises
	'build-cache': BuildCache,
	// order-it exercises
	'order-pipeline': OrderPipeline,
	'order-memory': OrderMemory,
	'order-pjrt': OrderPjrt,
	'spot-backtest': SpotBacktest,
	'spot-false-sharing': SpotFalseSharing,
	'spot-clone': SpotClone,
	'spot-tier': SpotTier,
	// structure builder: play and build with a live verdict
	'structure-array': StructureArrayFigure,
	'structure-list': StructureListFigure,
	'structure-hash': StructureHashFigure,
	// sorting steppers: one scripted play per algorithm
	'sort-bubble': SortBubbleFigure,
	'sort-insertion': SortInsertionFigure,
	'sort-selection': SortSelectionFigure,
	'sort-shell': SortShellFigure,
	'sort-merge': SortMergeFigure,
	'sort-quick': SortQuickFigure,
	'sort-heap': SortHeapFigure,
	'sort-counting': SortCountingFigure,
	'sort-radix': SortRadixFigure,
	'sort-bucket': SortBucketFigure,
	// searching steppers: binary search and its family
	'search-binary': SearchBinaryFigure,
	'search-lower-bound': SearchLowerBoundFigure,
	'search-upper-bound': SearchUpperBoundFigure,
	'search-rotated': SearchRotatedFigure,
	'search-interpolation': SearchInterpolationFigure,
	'search-exponential': SearchExponentialFigure,
	// container builder: stack, queue, deque, heap, and priority queue
	'container-stack': ContainerStackFigure,
	'container-queue': ContainerQueueFigure,
	'container-deque': ContainerDequeFigure,
	'container-heap': ContainerHeapFigure,
	'container-priority-queue': ContainerPriorityQueueFigure,
	// tree builders: play and build with a live verdict and the invariant
	'tree-bst': TreeBstFigure,
	'tree-avl': TreeAvlFigure,
	'tree-red-black': TreeRedBlackFigure,
	'tree-btree': TreeBtreeFigure,
	// graph interactive: a builder with a live verdict, and a pathfinder stepper
	'graph-builder': GraphBuilderFigure,
	pathfinder: PathfinderFigure,
};

export function figureFor(slug: string): Component | null {
	return FIGURES[slug] ?? null;
}
