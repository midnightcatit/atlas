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
	'virtual memory':
		'An indirection layer where a program uses virtual addresses that the hardware maps to physical memory, so each process sees its own large, private space.',
	'virtual address':
		'The address a program uses. The MMU translates it to a physical address before memory is touched.',
	'physical address': 'The address the memory chips actually see, after translation.',
	mmu:
		'Memory management unit: the part of the CPU that translates every virtual address to a physical one, using the TLB and the page table.',
	'page table':
		'The per-process table that maps each virtual page to a physical frame, plus permission and status bits.',
	'page table entry':
		'One row of the page table: the physical frame for a virtual page, with its permission and status bits.',
	'page fault':
		'A trap the MMU raises when an access cannot be translated, either because the page is not mapped or is not in memory yet.',
	'page walk':
		'The hardware reading the page table, level by level, to find the translation a TLB miss needs.',
	'tlb reach': 'How much memory the TLB can cover: its number of entries times the page size.',
	'huge page':
		'A much larger page, such as 2 MiB or 1 GiB, that lets one TLB entry cover far more memory.',
	'virtual page number':
		'The high bits of a virtual address, which name the page; the low bits are the offset within it.',
	offset:
		'The low bits of an address that select a byte within a page; translation leaves them unchanged.',
	'present bit':
		'A page table entry bit saying whether the page is currently in physical memory.',
	'dirty bit':
		'A page table entry bit set when the page has been written, so the kernel knows it must be saved before eviction.',
	'accessed bit':
		'A page table entry bit the hardware sets on use, so the kernel can see which pages are hot.',
	'nx bit':
		'A page table entry bit that forbids executing code from that page, which blocks many attacks.',
	'copy-on-write':
		'Sharing a page read-only until someone writes it, then copying it so each process gets its own.',
	'demand paging': 'Loading a page into memory only when it is first touched, not when it is allocated.',
	pinned:
		'A page locked in physical memory so it is never paged out, needed for DMA and latency work.',
	'working set': 'The pages a program is actively using; if they do not fit in memory, it thrashes.',
	thrashing:
		'When a program spends more time faulting pages in and out than doing useful work.',
	asid:
		'Address space identifier: a tag that lets the TLB hold translations for several processes at once.',
	frame: 'A physical page: the unit of physical memory a virtual page is mapped to.',
};

export function define(term: string): string | null {
	return GLOSSARY[term.trim().toLowerCase()] ?? null;
}
