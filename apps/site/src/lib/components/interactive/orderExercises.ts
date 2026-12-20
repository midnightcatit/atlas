/**
 * The order-it exercises. Each one is a short list of stages in the module's own
 * terms, the one right order, and a goal in a sentence. There is one right order
 * per exercise here: each sequence is a real chain where every step depends on the
 * one before it, so there is no second correct order to accept and the check can
 * name a single pair.
 *
 * The exercises live here, beside the primitive that draws them, and a figure
 * component places each one in the module it belongs to.
 */
import { checkOrder, type OrderExercise } from './orderModel';

/** Build an exercise, binding its check to its own data. */
function ex(spec: Omit<OrderExercise, 'check'>): OrderExercise {
	const exercise: OrderExercise = {
		...spec,
		check: (chosen) => checkOrder(exercise, chosen),
	};
	return exercise;
}

/** The stages an instruction passes through, in the order it passes through them. */
export const ORDER_PIPELINE: OrderExercise = ex({
	id: 'pipeline-stages',
	title: 'Order the pipeline stages',
	goal: 'An instruction does not happen all at once. Put the stages it passes through in order, from the first thing the machine does with it to the last.',
	unit: 'stage',
	stages: [
		{ id: 'if', label: 'fetch' },
		{ id: 'id', label: 'decode' },
		{ id: 'ex', label: 'execute' },
		{ id: 'mem', label: 'memory access' },
		{ id: 'wb', label: 'write back' },
	],
	order: ['if', 'id', 'ex', 'mem', 'wb'],
	pass: 'That is the order. An instruction is fetched, decoded, executed, reaches memory if it needs to, and has its result written back. A pipeline overlaps those stages, so the next instruction is already moving while this one finishes.',
});

/** The levels of the memory hierarchy, smallest and fastest first. */
export const ORDER_MEMORY: OrderExercise = ex({
	id: 'memory-levels',
	title: 'Order the memory hierarchy',
	goal: 'Order the levels of memory from the smallest and fastest, closest to the core, to the largest and slowest. A load walks down them until it finds the value it needs.',
	unit: '',
	stages: [
		{ id: 'reg', label: 'registers' },
		{ id: 'l1', label: 'L1 cache' },
		{ id: 'l2', label: 'L2 cache' },
		{ id: 'l3', label: 'L3 cache' },
		{ id: 'dram', label: 'DRAM' },
		{ id: 'ssd', label: 'SSD' },
	],
	order: ['reg', 'l1', 'l2', 'l3', 'dram', 'ssd'],
	pass: 'That is the ladder. Registers answer within a cycle, then L1 in a few, then L2, L3, DRAM, and the SSD last, each level larger and slower than the one above it. A load stops at the first level that holds what it needs.',
});

/** The PJRT layers, from the model graph down to the device. */
export const ORDER_PJRT: OrderExercise = ex({
	id: 'pjrt-layers',
	title: 'Order the PJRT layers',
	goal: 'Put the stack in order from the model graph the framework builds down to the device that runs it. Each layer sits on the one below it.',
	unit: '',
	stages: [
		{ id: 'graph', label: 'model graph' },
		{ id: 'program', label: 'compiled program' },
		{ id: 'client', label: 'PjRtClient' },
		{ id: 'api', label: 'PJRT C API' },
		{ id: 'plugin', label: 'device plugin' },
		{ id: 'device', label: 'device' },
	],
	order: ['graph', 'program', 'client', 'api', 'plugin', 'device'],
	pass: 'That is the stack. The framework builds a model graph, compiles it into a program, and hands it to the PjRtClient. The client crosses the PJRT C API to a device plugin, and the plugin drives the device.',
});

/** Every order-it exercise, so a count of them is the list and not a hand-kept number. */
export const ORDER_EXERCISES: OrderExercise[] = [ORDER_PIPELINE, ORDER_MEMORY, ORDER_PJRT];
