/**
 * Plain-English definitions for the inline term buttons. One entry per term,
 * keyed by the token used in content as [[key]] or [[key|shown]]. Keep each one a
 * short, plain sentence: this is the popover a reader gets when the word is new.
 *
 * Terms are matched case-insensitively and trimmed. A term used in content with no
 * entry here renders as plain text, so nothing breaks while the glossary fills in.
 */
export const GLOSSARY: Record<string, string> = {
	clock:
		'A signal that ticks at a fixed rate and tells the circuit when to change state.',
	latch:
		'A one-bit memory that lets its input through while an enable is high, and holds it otherwise.',
	'flip-flop':
		'A one-bit memory that copies its input only at a clock edge and holds it the rest of the time.',
	register: 'A row of flip-flops that stores one word and updates all at once on the clock.',
	'metastability':
		'When a flip-flop samples an input right at its edge, its output can hang between 0 and 1 for a moment before settling.',
	synchronizer:
		'Two or more flip-flops in a row that give an outside signal time to settle before the rest of the circuit uses it.',
	'setup time':
		'How long before the clock edge the input must be steady for a flip-flop to read it correctly.',
	'hold time':
		'How long after the clock edge the input must stay steady so the flip-flop does not read the next value early.',
	'propagation delay':
		'How long a gate takes to change its output after its input changes.',
	slack:
		'The spare room in a clock period after the slowest path has finished. Negative slack means the clock is too fast.',
	'critical path':
		'The slowest chain of logic between two storage points. It sets the fastest the circuit can run.',
	'finite state machine':
		'A circuit with a fixed set of states that moves between them based on inputs, with the current state held in flip-flops.',
	'state machine': 'See finite state machine.',
	mux:
		'A multiplexer: a selector that forwards one of several inputs, chosen by some select bits.',
	lut:
		'A lookup table: a small memory that holds a truth table and returns the entry for the current inputs. How FPGAs build logic.',
	hazard:
		'A brief wrong output from a circuit while its inputs change, before the value settles.',
	glitch: 'A short, unintended pulse, usually a hazard seen on an output.',
	latency: 'The time one operation takes from start to finish.',
	throughput: 'How many operations finish per unit of time, regardless of how long each one takes.',
	jitter: 'Variation in a signal or timing from one event to the next.',
	pipeline:
		'Splitting work into stages separated by registers, so several operations are in flight at once and one finishes per clock.',
	cache:
		'A small, fast memory that holds recently used data close to the CPU, so most reads avoid slow main memory.',
	'cache line': 'The fixed-size block of memory a cache moves and tracks, typically 64 bytes.',
	'false sharing':
		'When two threads write different variables that happen to sit on the same cache line, so each write slows the other down.',
	'page':
		'A fixed-size block of virtual memory, typically 4 kilobytes, that the operating system maps to physical memory.',
	tlb: 'Translation lookaside buffer: a small cache of recent address translations, so most memory access skips the page table.',
	syscall:
		'A request from a program to the operating system kernel, such as reading a file or sending a packet.',
	'context switch': 'When the operating system stops one thread and starts another, saving and restoring its state.',
	atomic:
		'An operation that completes as one indivisible step, so no other thread can see it half done.',
	'lock-free':
		'A data structure that stays correct without locking, using atomic operations so threads never block each other.',
	'ring buffer':
		'A fixed circular queue of slots, often used to pass data between two threads with no locks.',
	numa:
		'Non-uniform memory access: on a multi-socket machine, memory attached to one CPU is faster for that CPU than the other.',
	'dma':
		'Direct memory access: a device moving data to or from memory without the CPU copying each byte.',
	'kernel bypass':
		'Handling network or device I/O in user space instead of through the kernel, to cut the per-message overhead.',
	'percentiles':
		'Ways to describe a distribution above the average, such as the 99th percentile, which is the value 99 percent of events beat.',
	tsc:
		'The timestamp counter: a fast CPU register that counts cycles or a fixed rate, used for low-overhead timing.',
	ipc: 'Instructions per cycle: how many instructions a processor completes each clock, on average.',
	'out of order':
		'A processor that runs instructions as their inputs become ready, not strictly in program order.',
	'speculation':
		'A processor guessing the outcome of a branch and running ahead, discarding the work if the guess was wrong.',
	'cache miss':
		'A memory read that is not in the cache, so the CPU must wait for a slower level of memory.',
	'write-back':
		'A cache policy where writes go to the cache first and reach main memory only when the line is evicted.',
	nanosecond:
		'One billionth of a second. Light travels about 30 centimetres in that time, which bounds how far a signal can go per clock.',
	'truth table':
		'A table listing the output for every combination of inputs. It is the complete description of a combinational circuit.',
	'sum of products':
		'One product (AND) term for each row where the output is 1, OR-ed together. A direct way to build any function.',
	minterm:
		'One row of a truth table where the output is 1, written as a product of all the inputs.',
	'karnaugh map':
		'A grid of the truth table in an order where neighbouring cells differ by one input, so groups of 1s you can circle are the product terms you can write.',
	multiplexer:
		'A selector that forwards one of several inputs to its output, chosen by some select lines.',
	decoder:
		'A circuit that turns an n-bit number into one active line out of 2 to the n, the way an address picks one memory word.',
	encoder: 'The inverse of a decoder: it turns one active line back into a binary number.',
	comparator: 'A circuit that decides whether two values are equal, or which is larger.',
	"two's complement":
		'A signed format where the top bit has negative weight, so negating is "flip every bit and add one". One zero, and subtraction is addition.',
	overflow:
		'When an arithmetic result does not fit the width, so the bits wrap to a value that is wrong.',
	'fixed point':
		'A number stored as an integer with the binary point at a fixed position, so the step size is uniform and results are reproducible.',
	'carry lookahead':
		'An adder that computes the carries with a tree rather than letting them ripple, trading area for depth.',
	'array multiplier':
		'A hardware multiplier: a grid of AND gates making partial products, and an adder tree to sum them.',
	resolution: 'The smallest step between two representable values.',
	"ones' complement": 'A signed format where negation flips every bit. It has two zeros and is rarely used today.',
	'sign-magnitude': 'A signed format where the top bit is the sign and the rest is the size.',
	'instruction set':
		'The set of operations a processor understands, and the contract a program is written against. Also called the ISA.',
	isa: 'Instruction set architecture: the programmer-visible contract of a processor.',
	opcode: 'The part of an instruction that says which operation it is.',
	'addressing mode':
		'How an instruction names its operand: a constant, a register, or a memory address computed from registers.',
	'load/store':
		'A style of ISA where only load and store touch memory; arithmetic works on registers.',
	risc: 'Reduced instruction set: few, simple, fixed-length instructions that are easy to decode.',
	cisc: 'Complex instruction set: many instructions, often variable length, that do more per instruction.',
	'pc-relative':
		'An address formed from the program counter plus an offset, so code can move without changing its branches.',
	abi:
		'Application binary interface: the calling convention and data layout that let separately compiled code work together.',
	'calling convention':
		'The rules for a function call: which registers pass arguments, which return values, and which the callee must preserve.',
	'stack frame':
		'The block of stack a function uses for its locals, saved registers, and return address.',
	interrupt:
		'A signal from a device to the CPU that says an event happened, so the CPU pauses what it is doing and runs a handler.',
	polling:
		'Checking a device over and over to see if it is ready, instead of waiting to be told.',
	bus: 'A shared set of wires and a protocol that devices use to move data and addresses between each other and memory.',
	iops: 'Input/output operations per second: how many device requests finish each second.',
	'seek time':
		'How long a hard disk takes to move its head to the target track. Usually the largest part of a random read.',
	'rotational latency':
		'How long a hard disk waits for the wanted sector to spin under the head, on average half a rotation.',
	'page cache':
		"The kernel's copy of recently read file data, kept in memory so a repeat read never touches the device.",
	'block device':
		'A device that reads and writes fixed-size blocks, such as a disk, addressed by block number.',
	'solid-state drive':
		'A storage device with no moving parts, built from flash memory, so a random read is fast and its cost barely depends on where the data sits.',
	'memory-mapped i/o':
		"Wiring a device's registers into the same address space as memory, so ordinary loads and stores reach the device.",
	'programmed i/o':
		'Moving data by having the CPU run a loop that copies each word to or from the device, one at a time.',
	'disk scheduling':
		'Choosing the order to serve the pending disk requests, to cut how far the head has to move.',
};

export function define(term: string): string | null {
	return GLOSSARY[term.trim().toLowerCase()] ?? null;
}
