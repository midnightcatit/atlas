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
	'instruction fetch':
		'The pipeline stage that reads the next instruction from memory, at the address in the program counter.',
	'instruction decode':
		'The pipeline stage that reads the instruction fields and works out which operation and registers it names.',
	execute:
		'The pipeline stage that does the arithmetic or logic, and works out the address for a load or store.',
	'write back':
		'The last pipeline stage, which writes a result into the register file.',
	'pipelining':
		'Overlapping the stages of many instructions so a new one starts before the last has finished.',
	'data hazard':
		'A need to read a value that an earlier instruction still in the pipeline has not written yet.',
	'load-use hazard':
		'A data hazard where an instruction needs a value a load has not yet brought back from memory, so it costs a stall even with forwarding.',
	'control hazard':
		'A hazard from a branch: the next instruction to fetch depends on a branch whose outcome is not known yet.',
	'structural hazard':
		'A hazard from two instructions wanting the same hardware in one cycle, such as one memory port for both a fetch and a load.',
	'operand forwarding':
		'Wiring a result from a later pipeline stage straight to the stage that needs it, so the value skips the trip through the register file.',
	bypassing: 'See operand forwarding.',
	'pipeline stall':
		'Holding the front of the pipeline for a cycle so a later instruction waits for a value to be ready.',
	bubble:
		'A do-nothing slot inserted into the pipeline during a stall. It carries no work but still costs a cycle.',
	'branch prediction':
		'Guessing a branch outcome before it is computed, so the pipeline keeps fetching instead of waiting.',
	'branch predictor':
		'The circuit that makes the branch guess and tracks how it has gone, often a small table of counters indexed by branch address.',
	'branch misprediction':
		'A wrong branch guess. The speculatively run work is thrown away and the correct path restarts, costing the fetch-to-execute distance in cycles.',
	'saturating counter':
		'A small counter that steps one toward taken or not-taken per outcome and stops at the ends. Two bits give four states.',
	superscalar:
		'A processor that can fetch, decode, and issue more than one instruction in a cycle.',
	'in-order':
		'Running instructions strictly in program order, one after another.',
	'instruction-level parallelism':
		'Independent instructions a processor can overlap or run at once, which is what the pipeline and an out-of-order core exploit.',
	cpi:
		'Cycles per instruction: how many clock cycles each instruction costs on average. The reciprocal of IPC.',
	'register renaming':
		'Mapping the few architectural registers onto a larger pool of physical ones, so independent uses of one register name stop looking dependent.',
	'reorder buffer':
		'A queue that holds in-flight instructions and retires their results in program order, so an out-of-order core still commits in order.',
	branchless:
		'Code that computes both sides of a condition and selects, instead of branching, so there is no guess to mispredict.',
	'misprediction penalty':
		'The cycles lost to a wrong branch guess, roughly the distance from fetch to execute.',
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
	'memory hierarchy':
		'The ladder of storage from the registers to the SSD, each level larger and slower than the one above it, so a load walks down only as far as it must.',
	'cache hit':
		'A memory access that finds its data already in the cache, so the core never waits on the slower levels below.',
	index:
		'The middle bits of an address, used to pick which set in the cache a line can live in.',
	tag:
		'The top bits of an address, stored with a cached line and compared on every access to confirm the right block is present.',
	'working set':
		'The slice of memory a program is actively using over a short window of time. When it outgrows a cache level, that level stops helping.',
	'direct-mapped':
		'A cache with one line per set, so each address has exactly one place it can go and two addresses can force each other out.',
	associativity:
		'How many lines each set of a cache holds. More ways mean fewer collisions and more comparators, up to the point where the gains flatten out.',
	'lru':
		'Least recently used: a replacement policy that evicts the line untouched for the longest, on the guess that the past is a guide to the near future.',
	stall:
		'A cycle or cycles in which the core can do no useful work, often because it is waiting on a value from a slower level of memory.',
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
	thrashing:
		'When a program spends more time faulting pages in and out than doing useful work.',
	asid:
		'Address space identifier: a tag that lets the TLB hold translations for several processes at once.',
	frame: 'A physical page: the unit of physical memory a virtual page is mapped to.',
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
	'managed service':
		'A piece of infrastructure someone else runs for you, reached over the network, priced by use.',
	'object storage':
		'A store for whole blobs of data addressed by key, such as S3 or GCS. Simple and cheap, and slow to list or search.',
	cdn:
		'A content delivery network: copies of your static data cached on servers near the user, so the request travels less far.',
	'load balancer':
		'A front door that spreads incoming requests across several servers and hides the ones that are down.',
	tls: 'Transport Layer Security: the handshake and encryption that turn a plain connection into a private one.',
	redis:
		'An in-memory key-value store, used as a cache, a session store, or a fast queue. A process with a hash table and a single-threaded loop.',
	'message queue':
		'A buffer that holds work for later, so a producer can hand off a job without waiting for the consumer. Kafka and SQS are examples.',
	warehouse:
		'A database built for large analytical scans over history, such as Snowflake or BigQuery, separate from the row-store that runs the app.',
	'vector store':
		'A database of embeddings that finds the nearest vectors to a query, used to retrieve context for a model.',
	gpu:
		'A processor with thousands of simple cores, built for the same operation over a lot of data at once, which is what model math is.',
	'api gateway':
		'The single entry point for an API: it authenticates, rate limits, and routes to the services behind it.',
	'retrieval augmented generation':
		'Fetching relevant text with a search or a vector store and putting it in the prompt, so the model answers from your data.',
	rag: 'Short for retrieval augmented generation.',
	process:
		'A running program with its own address space, open files, and identity, isolated from every other process.',
	thread:
		'An execution stream inside a process. Threads of one process share its memory and files, but each has its own registers and stack.',
	kernel:
		'The core of the operating system: the code the CPU enters to schedule work, manage memory, and touch devices, running in kernel mode.',
	'user mode':
		'The restricted privilege level a normal program runs at, where it cannot touch devices or the page tables and must ask the kernel.',
	'kernel mode':
		'The unrestricted privilege level the operating system runs at, where it can change memory mappings and talk to hardware.',
	scheduler:
		'The part of the kernel that decides which thread runs next, and for how long.',
	preemption:
		'The kernel stopping a running thread before it yields, usually on a timer, in order to run another.',
	'round-robin':
		'A scheduling policy that gives each ready thread a fixed time slice in turn, which is fair and blind to what it interrupts.',
	vdso:
		'A small page the kernel maps into every process so some system calls, such as reading the clock, are served without a trap.',
	'data race':
		'Two threads touching the same memory with no ordering between them, where at least one writes. In C, C++, and Rust it is undefined behaviour, not just a lost write.',
	'memory model':
		'The contract that says which reorderings of memory operations across threads are allowed, and which are forbidden.',
	'happens-before':
		'The relation that says one operation must be visible before another across threads. Operations with no such relation are concurrent.',
	'store buffer':
		'A small queue of a core\'s recent writes, so a store can be fast. It is why one thread\'s write can be invisible to another for a while, and why release stores exist.',
	'release ordering':
		'A store that publishes everything written before it, so a reader that sees it also sees the earlier writes.',
	'acquire ordering':
		'A load that observes a release and makes everything before that release visible. Release and acquire are the two halves of one pairing.',
	allocator:
		'The code that hands out and reclaims heap memory, such as malloc and free, or the machinery behind a language\'s heap objects.',
	ownership:
		'Rust\'s rule that each value has exactly one owner, moving hands ownership on, and the value is freed when its owner goes out of scope.',
	borrow:
		'A reference in Rust. A shared borrow lets many readers in, an exclusive borrow lets one writer, and never both at once.',
	raii:
		'Resource acquisition is initialization: acquire a resource in a constructor and release it in a destructor, so cleanup runs on every exit path.',
	'undefined behaviour':
		'A program doing something the language does not define. The compiler may assume it never happens, which can turn a bug into wrong output rather than a crash.',
	'garbage collection':
		'Freeing memory automatically, later, in a pause the program does not control. The trade against Rust\'s ownership is convenience versus determinism.',
	lexer:
		'The compiler pass that turns raw source text into a stream of tokens, such as numbers, names, and operators.',
	linker:
		'The tool that joins object files and libraries into one executable, resolving symbols and fixing up addresses.',
	loader:
		'The part of the system that maps a program and its shared libraries into memory and starts it running.',
	runtime:
		'The code that runs around a program: startup, the allocator, threads, and, in a managed language, the garbage collector.',
	'register allocation':
		'The compiler pass that assigns the unlimited virtual registers of the IR onto the few real registers, spilling the rest to the stack.',
	'intermediate representation':
		'A machine-independent form a compiler lowers source into and optimizes, before generating code for a specific processor.',
	symbol:
		'A name in an object file, such as a function or a variable, that the linker must match to a definition.',
	relocation:
		'A fix-up the linker or loader applies to a place in the code that assumed an address it could not know until layout or load time.',
	plt:
		'The procedure linkage table and the global offset table: the indirection a dynamic call goes through, because the shared library\'s address is not known until load.',
	socket:
		'The kernel\'s handle for a network connection, which a program reads and writes as if it were a file.',
	'ethernet frame':
		'A link-layer unit of data on Ethernet: a 14-byte header of MAC addresses and a type, a payload, and a checksum.',
	packet:
		'A network-layer unit of data, with a source and destination address, routed hop by hop across networks.',
	'ip address':
		'The address that names a host on an IP network, so packets can be routed toward it.',
	tcp:
		'The transport protocol that turns unreliable packets into an ordered, reliable byte stream, at the cost of a connection and head-of-line blocking.',
	udp:
		'The transport protocol that adds ports to IP and nothing else: no connection, no order, no retransmission. The choice for latency.',
	port:
		'A 16-bit number that, with an IP address, names one conversation on a host, so many programs can share one machine.',
	nic:
		'Network interface card: the device that owns the wire, moves frames to and from memory by DMA, and signals the CPU.',
	'network stack':
		'The kernel code that receives and sends packets, walking them up and down the protocol layers and matching them to sockets.',
	napi:
		'The Linux mechanism that switches a network driver from one interrupt per packet to polling a batch under load, to avoid interrupt livelock.',
	'af-xdp':
		'A Linux socket that binds a user-space ring to one NIC receive queue, so a program gets packets with no copy and no per-packet syscall.',
	dpdk:
		'A framework that drives a NIC from user space in poll mode, taking the device from the kernel entirely. It removes the stack and both copies.',
	rdma:
		'Remote direct memory access: a network card writes into another machine\'s application memory without either CPU touching the data.',
	simd:
		'Single instruction, multiple data: one instruction that operates on a whole vector of values at once.',
	ilp:
		'Instruction-level parallelism: independent instructions a processor can overlap, which the pipeline and an out-of-order core exploit.',
	perf:
		'The Linux profiling tool. perf stat gives whole-program counters, perf record samples and attributes time, and both read the CPU\'s hardware counters.',
	'monotonic clock':
		'A clock that never runs backwards, so the difference between two readings is always a real elapsed time. On Linux, CLOCK_MONOTONIC.',
	'wall clock':
		'A clock that reports the time in the world and can be set or nudged, so a difference between two readings can be wrong after an adjustment.',
	'steady clock':
		'A clock whose rate does not change, used for timing rather than for naming the moment. The C++ name for a monotonic clock.',
	'invariant tsc':
		'A timestamp counter that ticks at a fixed rate no matter the core clock speed, which makes it usable as a steady ruler on modern CPUs.',
	rdtsc:
		'The x86 instruction that reads the timestamp counter. A handful of cycles, the cheapest timestamp a program can take.',
	histogram:
		'A count of how many samples fall in each value range, so a distribution can be seen instead of averaged away.',
	'tail latency':
		'The slow end of a latency distribution, such as the 99th percentile. The events a client notices and an average hides.',
	"little's law":
		'In a stable system, the average number of items in it equals the arrival rate times the average time each spends inside.',
	'coordinated omission':
		'A measurement bug where a load generator waits for each response before sending the next, so a stall hides the requests it should have sent and the reported tail is too optimistic.',
	'producer':
		'A thread that puts work into a queue or buffer for another thread to take out.',
	'consumer':
		'A thread that takes work out of a queue or buffer and processes it.',
	'memory barrier':
		'An instruction or compiler statement that stops loads and stores from being reordered across it, used to make a hand-off between threads visible in the right order.',
	fence:
		'A standalone memory barrier, used when the ordering cannot be attached to a particular load or store.',
	acquire:
		'A load ordering that guarantees everything written before a matching release is visible after this load. Pairs with release.',
	release:
		'A store ordering that guarantees everything written before it is visible before the store. Pairs with acquire.',
	'compare-and-swap':
		'An atomic instruction that stores a new value only if the old value is still what was expected, retrying otherwise. The building block of lock-free updates to a single word.',
	spsc:
		'Single-producer single-consumer: a queue with exactly one writer and one reader, which needs no lock and no compare-and-swap, only two counters and a fence.',
	disruptor:
		'A pre-allocated bounded ring buffer from LMAX, with producers and consumers coordinated by sequence counters and memory barriers instead of locks.',
	backpressure:
		'Slowing or refusing a producer when the consumer cannot keep up, so an unbounded queue never grows until memory runs out.',
	'first touch':
		'The rule that a page of physical memory is placed on the node of the CPU that writes it first, so whoever touches it first decides where it lives.',
	interleaving:
		'Spreading memory pages across every NUMA node, so no single node owns a shared buffer and the bandwidth is shared rather than concentrated.',
	'local memory':
		'DRAM attached to the same socket as the running core, reached through that socket own memory controller.',
	'remote memory':
		'DRAM attached to another socket, reached across the inter-socket link, so an access costs more than a local one.',
	numactl:
		'A Linux tool and library that binds a process or thread to a set of NUMA nodes and controls where its memory is placed.',
	madvise:
		'A system call that gives the kernel a hint about a memory range, such as asking for transparent huge pages on a hot region.',
	'pre-fault':
		'Touching every page of a region at startup so the page faults happen during warm-up and never on the hot path.',
	arena:
		'A large block of memory reserved up front and carved into smaller pieces, so allocation never calls the general allocator.',
	'memory pool':
		'A fixed set of pre-allocated blocks reused over and over, so allocating and freeing on the hot path is a pointer operation and never a call into the kernel.',
	'free list':
		'A list of unused blocks threaded together, popped to allocate and pushed to free. A stack of pointers, not a general allocator.',
	'bump allocator':
		'The simplest pool: a pointer that marches forward through an arena and is reset to the start when the whole region can be reused at once.',
	fpga:
		'Field-programmable gate array: a chip whose logic is configured in the field into a circuit you design, so the algorithm runs as wired logic with no fetch or decode.',
	smartnic:
		'A network card with a programmable engine, so parsing, filtering, and steering of packets happen on the card instead of on the host CPU.',
	pcie:
		'PCI Express: the bus between the CPU and add-in devices, with a round-trip latency in the hundreds of nanoseconds and finite bandwidth.',
	simt:
		'Single-instruction multiple-thread: the GPU model where many lanes run the same instruction over different data at once.',
	offload:
		'Moving work off the CPU onto another device that can do it more cheaply or closer to the data.',
	bitstream:
		'The configuration loaded into an FPGA that defines the circuit its logic blocks and routing form.',
	'hardware pipeline':
		'Stages laid out as physical circuits, so data flows through them one item per clock rather than through an instruction stream.',
	'hardware description language':
		'A language such as Verilog or VHDL used to describe a digital circuit, which synthesis turns into gates and routing.',
	'place and route':
		'The tool step that fits a synthesised design onto an FPGA or chip and wires the blocks together, subject to timing constraints.',
	'clock domain':
		'A region of a design running on one clock. Signals crossing between domains need synchronisation to avoid metastability.',
	'kernel launch':
		'The round trip that hands work to a GPU and starts it, costing microseconds before any compute happens.',
	batching:
		'Collecting several items and processing them together, so a fixed per-batch cost is shared instead of paid per item.',
	asic:
		'Application-specific integrated circuit: a chip built for one job, faster and cheaper per unit than an FPGA at volume but with a large fixed design cost.',
	deterministic:
		'Producing the same result and the same timing every time, which a fixed hardware pipeline does and a general CPU path does not.',
	'market data':
		'The stream of quotes and trades an exchange publishes, which a feed handler decodes into an order book.',
	'feed handler':
		'The process that receives a market data feed, decodes the wire format, arbitrates duplicate lines, and maintains the order book.',
	sequencer:
		'The part of a feed handler that tracks the last sequence number seen, so a missing message is detected rather than silently dropped.',
	'sequence number':
		'A counter on every feed message, in order, so a gap shows a lost packet and a duplicate can be dropped.',
	'gap fill':
		'Recovering missed feed messages, by asking a replay service or by rebuilding the book from a snapshot, before serving the next message.',
	arbitration:
		'Choosing between two feeds that carry the same messages, taking the copy with the next sequence number rather than whichever arrives first.',
	'order book':
		'The set of resting buy and sell orders, maintained as feed messages arrive, which a strategy reads to see the market.',
	'order gateway':
		'The process that takes a strategy decision, runs risk checks, encodes the order in the exchange protocol, and puts it on the wire.',
	'risk check':
		'A fast, deterministic test that an order is within limits and against a valid position, done on the hot path so it must not call out to anything.',
	'tick-to-trade':
		'The end-to-end time from a market data message arriving to an order leaving for the exchange. The number a low-latency team owns.',
	'co-location':
		'Placing a participant server in the exchange data center, close in space so it is close in time, since light sets a floor on the round trip.',
	snapshot:
		'A full copy of the order book at a point in time, used to rebuild after a gap too large to fill by replay.',
	ptp:
		'Precision Time Protocol, IEEE 1588: synchronises clocks across a local network to sub-microsecond accuracy, often with hardware timestamping in the NIC.',
	// module 27
	'random variable':
		'A number whose value depends on an outcome you cannot predict, such as the payoff of a coin toss or the return of tomorrow.',
	distribution:
		'The complete rule that says which values a random variable can take and how likely each is.',
	'expected value':
		'The probability-weighted average of a random variable: the number a long run of draws settles toward.',
	'law of large numbers':
		'The result that the running average of many independent draws converges on the expected value.',
	variance: 'How far the draws of a random variable spread around their mean, on average, squared.',
	'standard deviation': 'The square root of the variance, in the same units as the data.',
	volatility:
		'The standard deviation of returns, usually rescaled to a year, and the number markets quote most.',
	'conditional probability': 'The chance of one event given that another has happened.',
	independent: 'Two events are independent when knowing one tells you nothing about the other.',
	'bayes rule':
		'A rule for updating a belief when evidence arrives: combine the prior with how likely the evidence is under each hypothesis.',
	'central limit theorem':
		'Add up many independent random variables with finite variance and the sum looks normal, whatever shape you started with.',
	'fat tails':
		'When extreme outcomes are far more likely than a normal distribution predicts, so the bell curve understates the risk.',
	kurtosis:
		'A measure of how heavy the tails of a distribution are. The normal has kurtosis 3 by construction.',
	'random walk':
		'A process whose next value is the current value plus an independent random step, so it has no memory or drift.',
	'brownian motion':
		'The continuous limit of a random walk: a nowhere-smooth path whose increments over disjoint intervals are independent and normal.',
	'geometric brownian motion':
		'A price model that exponentiates a Brownian motion, so the price stays positive. The basis of Black-Scholes.',
	drift: 'The average growth rate of a process, the part that is not random.',
	diffusion: 'The random part of a process, set by its volatility.',
	martingale:
		'A process whose expected next value, given everything so far, equals its current value. The formal statement of a fair game.',
	'markov chain':
		'A process that moves between a fixed set of states, where the next state depends only on the current one.',
	regime: 'A persistent market state, such as calm or stressed, with its own behavior while it lasts.',
	stationary:
		'A process whose statistical rules do not change over time, so the same mean and spread hold in any window.',
	autocorrelation: 'How much a series is related to its own past at a given lag.',
	'monte carlo':
		'Estimating a quantity by simulating many random draws and averaging, with error shrinking like one over the square root of the count.',
	lognormal: 'The distribution of a variable whose logarithm is normal. A standard model for a positive price.',
	// module 28
	'ieee 754': 'The standard that fixes how almost every machine stores and rounds floating-point numbers.',
	'floating point':
		'A number stored as a sign, an exponent, and a fraction, so it covers a huge range at the cost of exact representation.',
	'double precision':
		'The 64-bit IEEE 754 format: 1 sign bit, 11 exponent bits, 52 fraction bits, about 16 decimal digits.',
	'sign bit': 'The one bit that carries whether a floating-point number is positive or negative.',
	exponent:
		'The field that sets the power of two a floating-point number is scaled by, stored with a bias so it is unsigned.',
	significand:
		'The fraction field of a floating-point number, holding the digits after the leading one, which is implicit.',
	'machine epsilon': 'The gap between 1.0 and the next representable number, about 2.22e-16 for a double.',
	ulp: 'Unit in the last place: the spacing between representable numbers near a given value.',
	'rounding': 'Replacing an exact result with the nearest representable value, ties to even by default.',
	'significant digits': 'The digits of a number that carry meaning, about 16 for a double.',
	subnormal: 'A number below the smallest normal floating-point value, stored with reduced precision.',
	infinity: 'A floating-point value larger than any finite number, produced by overflow or division by zero.',
	nan: 'Not a number: the result of an undefined operation such as 0/0 or the square root of a negative.',
	'catastrophic cancellation':
		'The loss of precision when subtracting two nearly equal numbers, so the small difference is mostly rounding error.',
	'condition number':
		'How sensitive a problem is to a small change in its inputs. A property of the problem, not the algorithm.',
	'numerically stable':
		'An algorithm whose computed answer is close to the exact answer of a nearby problem, so error does not grow without bound.',
	'kahan summation':
		'A compensated sum that tracks the low bits each addition drops and folds them back in, so error does not grow with the count.',
	'newton method':
		'A root finder that uses the derivative to jump to the estimate and converges quadratically near a simple root.',
	bisection:
		'A root finder that brackets a sign change and halves the interval each step. Slow but guaranteed to converge.',
	interpolation: 'Estimating a value between known points, by a straight line, a polynomial, or a spline.',
	'finite difference': 'Approximating a derivative with a small difference of function values.',
	'fused multiply add':
		'An operation that computes a times b plus c with a single rounding, keeping one more bit of accuracy.',
	// module 29
	'limit order book':
		'Two sorted lists of resting orders, buys and sells, with a rule for who fills first when they meet.',
	bid: 'A resting order to buy at or below a stated price. The best bid is the highest one.',
	ask: 'A resting order to sell at or above a stated price. The best ask is the lowest one.',
	spread: 'The gap between the best bid and the best ask, which a trade has to cross.',
	midpoint: 'Halfway between the best bid and the best ask. A reference price, not a tradable one.',
	'market order': 'An order to trade now at whatever price is available, taking liquidity from the book.',
	'limit order': 'An order to trade only at a stated price or better, which rests in the book if it does not cross.',
	liquidity: 'The size resting in the book that a taker can trade against without moving the price much.',
	depth: 'How much size is available at each price in the book, which sets the cost of trading a given size.',
	maker: 'A participant who posts a resting limit order and provides liquidity.',
	taker: 'A participant who crosses the spread with a marketable order and consumes liquidity.',
	'price-time priority':
		'The rule that better prices fill first and, at the same price, earlier orders fill first.',
	'queue position': 'Your place in line at a price level, which decides whether you fill before the orders behind you.',
	'adverse selection':
		'The risk that the orders trading against your resting quote are the informed ones, so you lose on the fill.',
	'price impact': 'How much a trade moves the price, growing with the size of the order relative to available liquidity.',
	'market impact':
		'The price move a trade causes by consuming resting liquidity, which grows with the order size relative to the market.',
	'tick size':
		'The minimum price increment a venue allows, such as one cent for most US stocks priced at or above a dollar.',
	slippage: 'The gap between the price you expected and the price you actually got, often from walking the book.',
	'order book imbalance': 'The ratio of resting buy size to sell size at the top of book, a weak signal of the next move.',
	'effective spread': 'Twice the distance between the trade price and the midpoint, what the taker actually paid.',
	vwap: 'Volume-weighted average price: the average price weighted by the volume traded at each price.',
	'market data feed': 'The stream of book changes and trades an exchange publishes to participants.',
	'round lot': 'The standard trading unit for a security, such as 100 shares in US equities.',
	aggressor: 'The order that crosses the spread and triggers a trade, as opposed to the resting order it fills.',
	'dark pool': 'A venue that does not display quotes, so large orders can trade without showing their hand.',
	'crossing': 'When an incoming order is marketable against a resting order and the two trade.',
	// module 30
	'matching engine':
		'The exchange component that applies incoming orders one at a time against the book and produces the resulting trades.',
	gateway:
		'The exchange edge that accepts an order, validates it, and hands it to the sequencer.',
	'fix':
		'A text, tag-value protocol for order entry and post-trade, where each field is a number, a delimiter, and a value.',
	'itch':
		'Nasdaq market data protocol: one compact binary message per book event, designed to be parsed at line rate.',
	'ouch': 'Nasdaq order-entry protocol, the binary counterpart to the ITCH feed.',
	'sbe':
		'Simple Binary Encoding: a FIX standard for a fixed, byte-aligned binary layout with no parsing ambiguity.',
	'pro-rata':
		'A matching rule that splits a fill at a price across resting orders in proportion to their size, instead of by arrival.',
	'fifo': 'First in, first out: at a price, the earliest resting order fills first. Also called price-time priority.',
	auction:
		'A window that collects orders and matches them all at once at a single clearing price, such as an opening or closing cross.',
	colocation:
		'Placing your server in the same data center as the exchange, often the same rack, to cut the network legs to microseconds.',
	'order lifecycle':
		'The sequence of states an order passes through, from new to live, partially filled, and a terminal state.',
	ack: 'Acknowledgement: the venue confirming it received and accepted an order, after which the order is known to be live.',
	'cancel replace':
		'Changing a resting order by cancelling it and adding a new one. On FIFO venues it usually loses the original queue position.',
	replay:
		'Rebuilding state by applying the ordered event log again, used to recover a replica after a gap or a restart.',
	'incremental feed': 'The ordered stream of book changes as they happen, applied on top of a snapshot.',
	'round trip': 'The full path from sending an order to receiving its result, the sum of every stage in between.',
	session: 'A connection between two parties with its own state, such as a FIX session with sequence numbers.',
	heartbeat: 'A periodic keepalive message that shows a connection is still alive and both sides agree on state.',
	// module 31
	backtest:
		'Replaying history to pretend you traded a signal, so you can see how it would have done before risking real money.',
	'look-ahead bias':
		'Using information in a backtest that you would not have had at the time of the decision, which makes the result impossible.',
	'survivorship bias':
		'Testing only on names that still exist, which quietly removes the losers and flatters the result.',
	overfitting: 'Tuning a strategy until it fits the noise in the past, so it will not survive on new data.',
	'value at risk':
		'A quantile of the loss distribution: the loss exceeded on a chosen fraction of days, such as 5 percent.',
	'twap':
		'Time-weighted average price: an execution algorithm that sends equal pieces on a fixed schedule.',
	'pre-trade risk':
		'Checks an order must pass before it leaves the firm, such as price band, size, position, and credit limits.',
	'position limit': 'A cap on how much of an instrument or a group a strategy is allowed to hold.',
	'kill switch':
		'A control that cancels all working orders and stops new ones in one action, the last line of defense.',
	drawdown: 'The fall from a running peak to the following trough. The maximum drawdown is the worst such fall.',
	'sharpe ratio': 'Average return divided by its standard deviation, usually annualized: return per unit of risk.',
	'pnl attribution':
		'Breaking a period return into the parts each position or factor contributed, so you know where the money came from.',
	'walk-forward':
		'Tuning on one window of data and testing on the next, rolling forward, so the test is always out of sample.',
	'paper trading':
		'Running a strategy live against real data with no orders sent, to exercise the whole path before risking capital.',
	// module 32
	'carrier wave':
		'A single pure tone that a transmitter wiggles to carry data. The wiggle, not the tone, holds the bits.',
	modulation:
		'Changing a carrier wave in a pattern that carries information, by moving its amplitude, its frequency, or its phase.',
	amplitude: 'How tall a wave is: the size of its swing above and below the middle.',
	frequency: 'How many times a wave repeats each second, measured in hertz.',
	phase: 'Where a wave sits in its cycle at a given instant, measured as an angle or a fraction of a cycle.',
	wavelength: 'The distance one full cycle of a wave covers, which is the wave speed divided by its frequency.',
	hertz: 'One cycle per second. A kilohertz is a thousand, a megahertz a million, a gigahertz a billion.',
	'radio symbol':
		'One discrete state of the carrier held for one time slot. One symbol can carry several bits at once.',
	qam: 'Quadrature amplitude modulation: a scheme that uses both amplitude and phase, so symbols sit on a grid in a plane.',
	constellation:
		'The set of allowed symbol states drawn as points in the amplitude and phase plane. Closer points mean less noise margin.',
	'signal-to-noise ratio':
		'How much stronger the wanted signal is than the noise around it, usually in decibels.',
	'bit error rate':
		'The fraction of bits that arrive wrong. A link is designed to hold it below a chosen threshold.',
	bandwidth:
		'The range of frequencies a signal occupies, and therefore how much data it can carry.',
	baseband: 'The signal before it is moved up to a carrier, or after it is moved back down, sitting near zero frequency.',
	mixer: 'A circuit that multiplies two signals, moving a signal up or down in frequency.',
	oscillator: 'A circuit that generates a steady tone at a chosen frequency, the source of the carrier.',
	antenna:
		'A conductor cut to resonate near one wavelength, which turns a changing current into a radiated wave and back.',
	gain: 'How much a stage multiplies a signal, usually in decibels.',
	spectrum: 'The range of radio frequencies, and who is allowed to use which part of it.',
	decibel:
		'A logarithmic scale for power ratios. An increase of 3 dB is about double the power, and 10 dB is ten times.',
	dbm: 'A power level in decibels relative to one milliwatt. Zero dBm is one milliwatt.',
	interference:
		'Other signals in the same band that mix with the wanted one and make it harder to read.',
	fading:
		'The rise and fall of received signal strength as reflections add together or cancel as things move.',
	'ism band':
		'A range of frequencies set aside for unlicensed use, such as the 2.4 GHz band shared by WiFi, Bluetooth, and microwave ovens.',
	'spread spectrum':
		'Spreading a signal over a much wider band than its data needs, so narrow interference can be averaged away and the link is harder to jam.',
	dsss: 'Direct sequence spread spectrum: mixing each data bit with a fast pseudorandom chip sequence before transmission.',
	ofdm: 'Orthogonal frequency division multiplexing: splitting one wide band into many narrow subcarriers, each carrying a slow symbol.',
	subcarrier: 'One narrow tone inside an OFDM signal, which carries its own low-rate symbol.',
	chip: 'One element of a spread spectrum code, faster than the data bit it spreads.',
	'free-space path loss':
		'How much a radio signal weakens with distance, about 6 dB more for every doubling, before walls and weather.',
	'line of sight':
		'A path with no obstruction between the two antennas, which is usually the strongest and cleanest one.',
	duplex: 'How a link carries both directions at once, either on separate frequencies or by taking turns in time.',
	multiplexing:
		'Sharing one medium among several signals, by splitting it in frequency, in time, or in code.',
	// module 33
	'line code':
		'The rule that turns bits into a voltage or light pattern on a wire, chosen so the receiver can recover the clock and the signal stays centered.',
	preamble:
		'A fixed pattern of transitions at the start of a frame that lets the receiver lock its clock and find the frame boundary.',
	'frame check sequence':
		'A checksum at the end of a frame, computed from the frame fields, that lets the receiver detect corruption.',
	fcs: 'Short for frame check sequence, the four-byte checksum on an Ethernet frame.',
	crc: 'Cyclic redundancy check: a checksum computed by dividing the data by a fixed polynomial, good at catching random bit errors.',
	'clock recovery':
		'Rebuilding the transmitter clock at the receiver from the transitions in the incoming signal.',
	'dc balance':
		'A line code property where the signal spends equal time high and low, so it does not drift and a simple receiver can track it.',
	'manchester encoding':
		'A line code that puts one transition in every bit, so the clock is always recoverable at twice the bandwidth.',
	'4b/5b': 'A block code that maps four data bits to five code bits, the extra bit chosen to avoid long runs with no transition.',
	'8b/10b': 'A block code that maps eight data bits to ten code bits, used by gigabit Ethernet on fibre.',
	'pam-5':
		'Pulse amplitude modulation with five levels, used on each pair of gigabit copper so one pair carries two bits per symbol.',
	'phy':
		'The physical layer device: the chip that turns frames into signals on the medium and back, below the MAC.',
	pcs: 'Physical coding sublayer, the part of the PHY that does the line coding and code-word framing.',
	pma: 'Physical medium attachment, the part of the PHY that serialises symbols and drives them at line rate.',
	pmd: 'Physical medium dependent, the analog part of the PHY that connects to this particular cable or fibre.',
	mii: 'Media-independent interface, the bus between an Ethernet MAC and its PHY, so either can be swapped.',
	fec: 'Forward error correction: extra coded bits that let the receiver fix some errors without a retransmission, at the cost of latency and bandwidth.',
	'twisted pair':
		'Two insulated copper wires twisted together, the common Ethernet cable. The twist cancels much of the interference the pair picks up.',
	cat6a: 'A grade of twisted pair cable rated to carry 10 Gbit/s for about a hundred metres.',
	fiber: 'A glass strand that carries data as pulses of light, with far less loss and far more reach than copper.',
	sfp: 'A small pluggable transceiver that holds the optics or the copper PHY and plugs into a switch port.',
	autonegotiation:
		'The handshake by which two Ethernet ports agree on speed and duplex before they send frames.',
	'duplex mismatch':
		'One end of a link in full duplex and the other in half, which causes collisions, loss, and the look of a slow link.',
	'collision domain':
		'The set of ports that share one wire, where only one may transmit at a time. Full-duplex switched links have none.',
	'csma/cd':
		'Carrier sense multiple access with collision detection: the old shared-Ethernet rule of listening before sending and backing off after a collision.',
	'interpacket gap':
		'A short idle time a sender must leave between frames, twelve bytes on Ethernet.',
	mtu: 'Maximum transmission unit: the largest payload a link will carry, 1500 bytes on standard Ethernet.',
	'jumbo frame':
		'An Ethernet frame larger than the standard 1500-byte payload, used on some local networks to cut header overhead.',
	'store and forward':
		'A switch design that receives a whole frame, checks its checksum, and then forwards it, so latency grows with frame size.',
	'cut-through':
		'A switch design that starts forwarding once it has read the destination address, holding latency low at the risk of forwarding a corrupt frame.',
	'eye diagram':
		'An overlay of many bit periods on an oscilloscope, which shows how clearly the levels can still be told apart.',
	'link budget':
		'The sum of a link loss and gain against the receiver sensitivity, which decides whether the signal is readable.',
	'insertion loss': 'The signal power a cable or connector removes as the signal passes through it.',
	crosstalk: 'Signal from one pair or channel leaking into another and adding interference.',
	'mac address':
		'A six-byte hardware address burned into a network interface, used to deliver a frame on one local link.',
	// module 34
	'csma/ca':
		'Carrier sense multiple access with collision avoidance: listen before sending, wait a random pause, and back off further after a failure. The wireless rule, because a sender cannot hear a collision over its own signal.',
	dcf: 'The distributed coordination function: the default 802.11 method where every station contends for the medium with no central scheduler.',
	difs: 'The DCF interframe space, a fixed idle time a station waits before it may start contending, 34 microseconds in 802.11g.',
	sifs: 'The short interframe space, a shorter fixed idle time that lets a reply such as an acknowledgement go first.',
	backoff: 'A random wait, counted in slot times, that a station serves before transmitting so two stations rarely start together.',
	'contention window': 'The range of backoff slot counts a station may choose from, which grows after a collision.',
	'exponential backoff': 'Doubling the contention window after each failed attempt, so a crowded channel spreads retries further apart.',
	'hidden node': 'Two stations that can both reach the access point but not each other, so each hears silence and they collide at the access point.',
	'rts/cts': 'Request to send and clear to send: an optional short exchange that reserves the medium and works around the hidden node problem.',
	'access point': 'The base station of a WiFi network that the clients associate with and that bridges them to the wired network.',
	beacon: 'A periodic management frame an access point broadcasts, about every 100 milliseconds by default, announcing the network.',
	ssid: 'The name a WiFi network advertises, which a client scans for and joins.',
	association: 'The step where a client joins an access point and both sides agree on the parameters of the link.',
	'channel width': 'How much spectrum one WiFi channel occupies, from 20 MHz up to 160 MHz when channels are bonded.',
	ofdma: 'Orthogonal frequency division multiple access: splitting a channel into resource units in time and frequency so many clients share one transmission.',
	mimo: 'Multiple input, multiple output: several antennas that send and receive at once, using the different paths through the room.',
	'spatial stream': 'One independent stream of data in a MIMO link, carried by its own set of antenna paths.',
	'mu-mimo': 'Multi-user MIMO: an access point serving several clients at once on the same frequency.',
	'guard interval': 'A short pause between OFDM symbols that absorbs reflections arriving late, so symbols do not smear into each other.',
	'frame aggregation': 'Packing several frames into one transmission so the fixed waiting around a transmission is paid once for a batch.',
	'clear channel assessment': 'The check a station makes to decide whether the medium is idle before it counts a backoff slot down.',
	rssi: 'Received signal strength indicator: a rough measure of how strong a signal arrives, used for link decisions.',
	roaming: 'Moving a client from one access point to another, which is a leave and rejoin rather than a seamless handover.',
	'co-channel interference': 'Another network using the same channel, which your own configuration cannot remove.',
	goodput: 'The useful data rate an application actually gets, after headers, retries, and protocol overhead.',
	// module 35
	piconet:
		'A Bluetooth network of one master and up to seven active slaves, the classic name for the small star.',
	central: 'In BLE, the device that owns the clock and starts the connection, usually a phone or a hub.',
	peripheral: 'In BLE, the device that advertises and is connected to, usually the small battery-powered thing.',
	'adaptive frequency hopping':
		'A Bluetooth technique that skips the channels that are busy, which keeps the link working alongside WiFi.',
	'advertising channel':
		'One of three BLE channels reserved for advertisements and connection requests, placed to avoid busy parts of the band.',
	'advertising interval':
		'How often a BLE peripheral broadcasts an advertisement, from about twenty milliseconds to about ten seconds.',
	'connection interval':
		'The schedule of connection events in a BLE link, from seven and a half milliseconds to four seconds.',
	'connection event':
		'One scheduled exchange in a BLE link: the central sends, the peripheral answers, and both then sleep until the next one.',
	'slave latency':
		'The number of connection events a peripheral may skip and still be counted present, which saves power and adds delay.',
	gatt:
		'The Generic Attribute Profile, the structure BLE uses to describe data as services and characteristics a client can read, write, or subscribe to.',
	'gatt service':
		'A named group of related BLE values, such as a battery service or a heart rate service.',
	characteristic:
		'One named value inside a BLE service, which a client can read, write, or subscribe to for notifications.',
	pairing: 'The one-time exchange by which two Bluetooth devices agree on keys and become able to encrypt the link.',
	bonding: 'Storing the keys from a pairing so two Bluetooth devices reconnect without repeating the exchange.',
	scatternet: 'Two or more Bluetooth piconets sharing a device, which lets small networks overlap.',
	gfsk: 'Gaussian frequency shift keying, the modest modulation BLE uses, which is simple and cheap to build.',
	'le audio': 'A newer BLE audio system that runs isochronous streams on the low-energy radio, with lower power and latency than classic audio.',
	'duty cycle': 'The fraction of time a radio is transmitting or receiving, which is most of a low-power design.',
	'supervision timeout':
		'The maximum time a Bluetooth link may go without a successful exchange before it is declared lost.',
	// module 36
	ue: 'User equipment: the phone or modem on a cellular network.',
	'base station':
		'The fixed radio that serves phones in its cell, an eNodeB in LTE and a gNodeB in 5G.',
	enodeb: 'The LTE base station, the node that talks to phones over the air and to the core over a wired link.',
	gnodeb: 'The 5G base station, the successor to the eNodeB.',
	ran: 'The radio access network: everything from the phone modem to the edge of the core, including the base stations.',
	epc: 'The evolved packet core, the LTE core network that authenticates phones and routes their data.',
	'5gc': 'The 5G core network, a service-based replacement for the LTE core.',
	amf: 'Access and mobility management function, the 5G core element that handles registration and tracking.',
	upf: 'User plane function, the 5G core element that carries and routes the data traffic.',
	rrc: 'Radio resource control: the signalling protocol that sets up and reconfigures the radio link, including a handover.',
	handover: 'Moving a phone from one base station to another while keeping its session alive, which costs a brief interruption.',
	'measurement report':
		'The phone measurement of its own and its neighbours signals that the network uses to decide whether to hand over.',
	'resource block':
		'The smallest unit an LTE scheduler assigns: twelve subcarriers of 15 kHz over one slot, 180 kHz of spectrum.',
	subframe: 'An LTE time unit, one millisecond long; ten of them make the ten millisecond radio frame.',
	slot: 'A short time unit in the radio frame. In 5G it shortens as the subcarrier spacing grows, from one millisecond down.',
	numerology: 'The set of radio parameters, chiefly the subcarrier spacing and the slot length, that a 5G carrier chooses.',
	'subcarrier spacing': 'The frequency gap between OFDM subcarriers, from 15 kHz up to 240 kHz in 5G.',
	scheduling: 'The base station\'s decision about which phone transmits or receives on which resource block in each slot.',
	'random access': 'The procedure a phone uses to reach a base station when it has no grant, used on connect and during a handover.',
	'carrier aggregation': 'Combining several radio carriers into one faster link to a single phone.',
	beamforming: 'Pointing the radio energy at the phone rather than spreading it, which raises range and rate.',
	'small cell': 'A low-power base station that covers a small area and adds capacity where people gather.',
	embb: 'Enhanced mobile broadband: the high-rate, ordinary-latency cellular use case that carries most traffic.',
	urllc: 'Ultra reliable low latency communication: the cellular mode aimed at a millisecond or so for control loops.',
	mmtc: 'Massive machine type communication: a cellular mode for very many small, low-power devices.',
	'nb-iot': 'Narrowband IoT: a slow, deep-coverage cellular mode for long-lived sensors.',
	'lte-m': 'The low-power, lower-rate LTE variant for battery-powered devices.',
	// module 37
	gnss: 'Global navigation satellite system: the general name for GPS, Galileo, GLONASS, BeiDou, and their kin.',
	gps: 'The United States global positioning system, a constellation of satellites that broadcast time for positioning.',
	pseudorange:
		'A satellite distance measured from signal travel time, called pseudo because it carries the receiver clock bias and an ambiguous whole number of milliseconds.',
	'clock bias':
		'The unknown offset between the receiver clock and satellite time, which adds the same error to every pseudorange and is solved alongside the position.',
	'atomic clock':
		'A clock accurate to a tiny fraction of a second over years, carried by each satellite, which is what makes the timing measurement possible.',
	trilateration:
		'Finding a position from distances to known points, by intersecting circles or spheres. Called multilateration when the fit uses more measurements than the four unknowns.',
	'dilution of precision':
		'A number that says how much a given satellite geometry amplifies timing error into position error. A wide spread of satellites is a small number and a strong fix.',
	ionosphere:
		'The charged upper atmosphere, which slows satellite signals slightly and adds a range error the receiver models and partly corrects.',
	troposphere:
		'The lower atmosphere, whose water vapour and pressure change the signal speed slightly and add another metre-scale error.',
	multipath:
		'A signal that arrives twice by reflecting off a building or the ground, which arrives late and moves the fix, the usual cause of a wobbling city position.',
	ephemeris:
		'A satellite\'s precise orbit and clock data, broadcast in the navigation message and used to place the satellite at the instant of transmission.',
	almanac:
		'Coarse orbit data for the whole constellation, broadcast slowly, that lets a receiver know which satellites are above the horizon.',
	'sbas':
		'Satellite-based augmentation system: corrections broadcast from a few geostationary satellites that lift a plain fix from metres to about one.',
	'differential gps':
		'A correction service that measures the error at a known point nearby and sends it out, cancelling most of the shared atmosphere error.',
	rtk:
		'Real-time kinematic: a carrier-phase technique with a nearby base station that reaches centimetre accuracy, used for surveying and machine guidance.',
	ppp:
		'Precise point positioning: a carrier-phase technique that reaches decimetres to centimetres using precise orbits and clocks, without a nearby base station.',
	'carrier phase':
		'The phase of the satellite carrier wave, measured far more finely than the code, which lets a receiver reach centimetres once it resolves the whole number of cycles.',
	'ca code':
		'The coarse acquisition code on the GPS L1 signal, the civilian pseudo-random code that repeats every millisecond and gives about 293 metres per chip.',
	tdoa: 'Time difference of arrival: locating a transmitter from the differences between arrival times at several receivers, used for radio and cell positioning.',
	meo: 'Medium Earth orbit, the band around 20,000 kilometres where navigation satellites fly, giving about a twelve hour period.',
	'time transfer':
		'Using a timing signal such as GNSS to synchronise clocks at two places, which is how much of the world\'s precise time is kept.',
	// module 38
	'data structure':
		'A way of arranging data in memory so the operations a program performs most often are cheap.',
	array:
		'Values stored back to back in memory and reached by position, so any element is one step away.',
	'linked list':
		'A chain of nodes where each node holds a value and a pointer to the next. Inserting is a pointer change, but reaching the nth item is a walk.',
	'hash function':
		'A function that turns a key into a number, used to pick a slot in a hash table. The same key always gives the same number.',
	'hash table':
		'An array of buckets where a hash of the key picks the slot, so lookup is near constant time on average.',
	bucket:
		'One slot of a hash table. A bucket can hold a single entry or a short chain when two keys hash to it.',
	collision:
		'When two different keys hash to the same bucket. The table handles it by chaining the entries or probing for a free slot.',
	'load factor':
		'The number of stored keys divided by the number of buckets. Past a threshold the table grows and rehashes so lookups stay fast.',
	'binary search tree':
		'A tree where every left child is smaller and every right child larger, so a lookup drops into one half at each step.',
	'balanced tree':
		'A search tree that rearranges itself on insert and delete to keep its height logarithmic, so lookups stay fast.',
	'tree rotation':
		'A local rearrangement of a few tree nodes that changes the shape without breaking the ordering rule, used to rebalance.',
	heap:
		'A tree that keeps the smallest or largest value at the root, so the extreme value comes out in log n time. The home of a priority queue.',
	graph:
		'A set of things (vertices) and the links between them (edges). Maps, dependencies, and networks are all graphs.',
	vertex:
		'A node of a graph. In a road graph, a town; in a dependency graph, a package.',
	'adjacency list':
		'A graph stored as, for each vertex, the list of its neighbours. Uses memory and time proportional to the edges.',
	'depth-first search':
		'A graph search that follows one path to its end before backing up, run with a stack.',
	'breadth-first search':
		'A graph search that visits everything one step away, then two, run with a queue. Finds shortest paths when the edges are unweighted.',
	queue:
		'A first-in, first-out line: items leave in the order they arrived, with an add at the back and a take from the front.',
	stack:
		'A last-in, first-out pile: the most recent item comes off first, which is what a function call uses for its return addresses.',
	'binary search':
		'Finding a key in a sorted array by halving the range each step, so n keys take about log n comparisons.',
	'comparison sort':
		'A sort that learns only by comparing pairs of elements. The best any of them can do is time proportional to n log n.',
	amortized:
		'An average cost per operation over a long run, used when a rare expensive step is spread across many cheap ones.',
	hysteresis:
		'A rule that uses one threshold to change state and a different one to change back, so a value near the boundary does not flip back and forth.',
	'open addressing':
		'A hash table that keeps every entry in one array and resolves a collision by probing for the next free slot.',
	// module 39
	'balance factor':
		"The height of a node's left subtree minus the height of its right subtree, kept within minus one, zero, or one in an AVL tree.",
	trie:
		'A tree keyed by the characters of a string, where each edge is one character and the path to a node spells its prefix, so a lookup costs the key length.',
	'segment tree':
		'A tree over an array that stores an aggregate for each range, so a range query or a point update costs logarithmic time.',
	'union-find':
		'A structure that tracks which items belong to the same group as groups merge, answering find and union in near-constant time.',
	// module 40
	'topological sort':
		"A linear order of a directed graph's vertices where every edge points forward, so each item comes after everything it depends on.",
	// module 43
	'time complexity':
		'How the running time of an algorithm grows as the size of its input grows, described in big O notation.',
	'big o':
		'A notation for the upper bound on how a cost grows with input size, written O(...), keeping only the fastest-growing term and dropping constants.',
	asymptotic:
		'Describing how a function behaves as its input grows very large, rather than at any particular size.',
	'constant factor':
		'The multiplier in front of a growth term. Big O ignores it, but it decides between two algorithms of the same class and matters most when n is small.',
	'worst case':
		'The input of a given size that makes an algorithm do the most work, and the safe number to quote.',
	'dynamic array':
		'An array that grows itself when full, usually by doubling, so appends cost constant time on average despite an occasional copy.',
	recurrence:
		'An equation that defines a cost in terms of the same cost on a smaller input, used for divide-and-conquer algorithms such as merge sort.',
	// module 44
	abstraction:
		'A name that stands for a job and hides the details behind it, so the caller and the implementation can change independently.',
	interface:
		'The contract a piece of code offers: the operations, their inputs and outputs, and what they promise. The line between caller and implementation.',
	module:
		'A unit of code with a boundary, such as a file, a package, a class, or a crate, that publishes a small surface and hides the rest.',
	coupling:
		'How much one module needs to know about another. Loose coupling means a change in one rarely forces a change in the other.',
	cohesion:
		'How much the parts inside one module belong together. High cohesion means a module does one job and exposes little.',
	'information hiding':
		'Putting the decisions likely to change inside one module and publishing only what a caller needs, so the hidden details stay free to change.',
	layering:
		'Arranging a system in layers where each may call the one below it and nothing below calls up, which keeps the dependencies acyclic.',
	invariant:
		'Something that must always be true of a piece of data, enforced in one place, so every caller can rely on it.',
	refactoring:
		'Changing the shape of code without changing what it does, in small steps, with the tests green after each.',
	'design pattern':
		'A named solution to a recurring design problem, such as a factory, an adapter, or an observer. Useful shorthand, not a checklist.',
	'dependency inversion':
		'Making both the high-level and the low-level code depend on an interface the high-level code owns, so the concrete thing can be swapped.',
	seam:
		'A place in the code where a piece can be replaced or tested on its own, usually a boundary created by a good interface.',
	// module 45
	'unit test':
		'A test that checks one function or class in isolation, fast to run and precise about what broke.',
	'integration test':
		'A test that checks several parts working together, such as the code and a real database. Slower than a unit test, but it catches wiring mistakes.',
	'property test':
		'A test that states a rule which must hold for all inputs, and lets a generator try many inputs to break it.',
	'fuzz test':
		'A test that feeds random or malformed input to a program and checks it does not crash, hang, or misbehave.',
	fuzzer:
		'A tool that generates malformed or random input to find crashes and other defects.',
	assertion:
		'A statement in a test that must be true, which fails loudly when it is not.',
	'regression test':
		'One test added with a bug fix that reproduces the bug, so it can never return silently.',
	coverage:
		'The share of lines or branches a test suite executes. A map of what is untested, not a measure of what is tested.',
	oracle:
		'The way a test knows the right answer, such as an expected value, a property, or a slower reference implementation.',
	'test double':
		'A stand-in for a real dependency so a test can run in isolation, such as a stub, a fake, or a mock.',
	counterexample:
		'A failing input a property test found, and after shrinking the smallest one that still fails.',
	shrinking:
		'Reducing a failing input step by step to the smallest one that still fails, so the bug is easy to see.',
	'mutation testing':
		'Injecting small faults into the code and checking whether the tests notice, which measures how much the tests really check.',
	// module 46
	'version control':
		'A system that records every change to the source, so you can move between versions, compare them, and combine work from several people.',
	commit:
		'A snapshot of the whole source tree at a moment, with a message, an author, a time, and a pointer to the previous commit.',
	repository:
		'The store of a project history: every commit and the objects they point at, plus the names that point into the history.',
	branch:
		'A movable name pointing at a commit. Making a branch is cheap because it copies nothing, and committing moves the name forward.',
	merge:
		'Joining two lines of work by creating a commit with two parents, so both histories become one.',
	rebase:
		'Replaying your commits on top of another branch to get a linear history. It rewrites the commits, so it is for work you have not shared.',
	diff:
		'The change between two commits, computed on demand by comparing the snapshots.',
	'reproducible build':
		'A build that produces the same artifact byte for byte from the same source, whoever runs it and whenever.',
	dependency:
		'A library your project uses, fetched and pinned by a package manager instead of written by you.',
	'semantic versioning':
		'A version convention MAJOR.MINOR.PATCH where a major bump may break your code, a minor bump adds features without breaking it, and a patch fixes bugs.',
	lockfile:
		'The file that records the exact dependency versions and hashes that were installed, so every machine builds the same tree.',
	monorepo:
		'Keeping many projects in one repository, so a change can span them in one commit and be tested together.',
	'continuous integration':
		'Building and testing every change automatically on every push, so the main branch is always known to be good.',
	artifact:
		'The output of a build, such as a binary, a package, or a bundle of files, that is shipped or deployed.',
	// module 47
	'relational model':
		'A way to store data as tables of rows and columns, where tables relate to each other by key, and a query asks for the rows that match.',
	schema:
		'The declared shape of a database: the tables, the columns and their types, and the rules a valid row must meet.',
	'primary key':
		'The column or columns whose value names one row uniquely, so nothing else can stand in for it.',
	uuid:
		'A universally unique identifier: a 128-bit value, usually mostly random, that needs no coordination to be unique, though it does not sort by time.',
	'foreign key':
		'A column whose value must be the key of a row in another table, which the database enforces.',
	sql:
		'The declarative language for asking a relational database for data: you say what you want, and the engine works out how to get it.',
	'query plan':
		'The tree of steps the database chooses to answer a query, such as which index to use and how to join, picked by a cost estimate.',
	'b-tree':
		'A balanced, sorted search tree whose nodes are disk pages, so a lookup reads one page per level and a range walks the sorted leaf level.',
	transaction:
		'A group of statements that either all take effect or none do, so the database is never seen half changed.',
	acid:
		'The four promises of a transaction: atomicity, consistency, isolation, and durability.',
	'write-ahead log':
		'A log the database appends a change to and flushes before the page itself changes, so a crash can be replayed or undone on restart.',
	'isolation level':
		'How much one transaction is shielded from another running at the same time, trading some correctness anomalies for concurrency.',
	mvcc:
		'Multi-version concurrency control: keeping several versions of a row so a reader sees a consistent snapshot and never blocks a writer.',
	normalization:
		'Storing each fact once, in one table, and letting joins reassemble it, so a change never has to be made in several places.',
	denormalization:
		'Deliberately copying a value into more than one table for speed, a trade made on purpose after measuring.',
	'key-value store':
		'A store that holds one value under one key and answers lookups by key, with no schema and no joins.',
	'document store':
		'A store that keeps a whole nested record as one document, read and written as a unit, usually without cross-document joins.',
	// module 48
	replication:
		'Keeping copies of the same data on several machines, so the data survives one of them failing and reads can be served close by.',
	leader:
		'The one node in a replicated set that accepts writes and decides their order, with the others copying it.',
	follower:
		'A node that copies the leader writes in order and can serve reads, possibly a little behind.',
	quorum:
		'A majority of nodes, floor(N/2) + 1, whose agreement is enough to accept a value. It allows a minority to fail.',
	consensus:
		'Getting several nodes to agree on one value even when some fail, such as the next log entry or who is in charge.',
	raft:
		'A consensus algorithm with an elected leader and a replicated log, built to be easier to understand than Paxos.',
	'replicated log':
		'An ordered list of commands copied to every node, applied in the same order, so every node reaches the same state.',
	'split brain':
		'Two nodes both acting as leader at once. A majority vote per term is what prevents it.',
	'cap theorem':
		'The result that under a network partition a system cannot be both linearizable and available, so it must give up one.',
	partition:
		'Splitting data across nodes by a key so no single node holds everything. Also the network fault where nodes cannot reach each other.',
	'consistent hashing':
		'Hashing keys and nodes onto a ring so adding or removing a node moves only a share of the keys, not almost all of them.',
	'virtual node':
		'One physical node placed at many points on a hash ring, so its keys spread evenly instead of clustering on one node.',
	idempotent:
		'An operation that has the same effect whether it runs once or several times, so a retry is safe.',
	'at-least-once':
		'A delivery guarantee that a message arrives one or more times, with duplicates possible.',
	'exactly-once':
		'An effect that happens once and only once. Often built as at-least-once delivery plus an idempotent handler.',
	'two-phase commit':
		'An atomic protocol across several nodes: a coordinator asks all to prepare, then tells all to commit. Simple to describe and fragile when the coordinator fails.',
	linearizability:
		'The strongest useful consistency: every operation appears to take effect at a single instant, in an order consistent with real time.',
	'causal consistency':
		'Operations that are causally related keep their order, while unrelated ones may be seen in different orders. The strongest model that stays available under a partition.',
	'eventual consistency':
		'If writes stop, all copies converge on the same value eventually, with no promise about when.',
	failover:
		'Moving the leader role to another node when the current leader stops responding.',
	// module 49
	'preimage resistance':
		'Given a digest, no one can find an input that produces it. Costs about 2^n tries for an n-bit digest.',
	'collision resistance':
		'No one can find two different inputs with the same digest. Costs about 2^(n/2), the birthday bound, for an n-bit digest.',
	hmac:
		'A keyed message authentication code built from a hash and a secret key, which also defeats length-extension tricks against the plain hash.',
	'key derivation function':
		'A deliberately slow function that turns a password into a key, so guessing is expensive, used instead of a fast hash for stored passwords.',
	salt:
		'A random value stored with each password before hashing, so two users with the same password hash differently and precomputed tables do not work.',
	'symmetric encryption':
		'Encryption that uses one shared key to encrypt and decrypt, fast enough for bulk data.',
	'block cipher':
		'A cipher that encrypts a fixed-size block of data under a key, used inside a mode that handles a whole message.',
	aes:
		'The Advanced Encryption Standard, a block cipher with a 128-bit block and a key of 128, 192, or 256 bits.',
	iv:
		'An initialisation vector: a value combined with the first block of a message so identical plaintexts encrypt differently. Must not repeat under one key.',
	nonce:
		'A number used once. In encryption it keeps repeated messages from producing repeated ciphertext, and reusing it can leak plaintext.',
	aead:
		'Authenticated encryption with associated data: one operation that both encrypts and authenticates, such as AES-GCM, so tampering is detected.',
	'asymmetric encryption':
		'Encryption with a public and private key pair, where one key locks and the other unlocks, slow but solving key distribution.',
	'public key':
		'The half of a key pair that anyone may hold, used to encrypt to the owner or to verify their signature.',
	'private key':
		'The secret half of a key pair, used to decrypt or to sign. Whoever holds it acts as that identity.',
	'digital signature':
		'A value made with a private key that anyone with the public key can verify, proving the signer and that the data is unchanged.',
	'diffie-hellman':
		'A key exchange where two parties each publish a value derived from a secret, and both compute the same shared key that a watcher cannot.',
	'forward secrecy':
		'The property that stealing a long-term key later does not reveal past session keys, because each session used a fresh secret.',
	certificate:
		'A signed statement that a public key belongs to a name, issued by a certificate authority the client trusts.',
	'certificate authority':
		'An organization whose signature on a certificate is trusted by browsers and systems to vouch for a public key.',
	mfa:
		'Multi-factor authentication: proving identity with more than one kind of factor, such as a password plus a code from a device.',
	jwt:
		'A JSON Web Token: a signed, often readable token carrying claims, which the holder presents as proof of a prior login. Signed, not secret.',
	// module 50
	http:
		'The request and response protocol of the web: a method, a path, headers, and a body out, and a status code, headers, and a body back.',
	header:
		'A named value in an HTTP message that carries metadata such as content type, caching rules, or credentials, separate from the body.',
	'status code':
		'A three-digit number in an HTTP reply whose first digit says the family: information, success, redirect, client error, or server error.',
	quic:
		'A transport built on UDP that carries streams independently, so a lost packet blocks only its stream. The base of HTTP/3.',
	'head-of-line blocking':
		'A stall where one slow item holds up everything queued behind it, as one response on an HTTP/1.1 connection blocks the next.',
	rest:
		'An API style that models resources with addresses and uses the HTTP methods and status codes for their operations.',
	grpc:
		'A remote procedure call system that uses a compiled schema and binary messages over HTTP/2, common between internal services.',
	protobuf:
		'Protocol buffers: a compact binary format for typed messages, generated from a schema file, used by gRPC.',
	graphql:
		'An API style with one endpoint where the client sends a query naming the fields it wants, so the response is exactly that shape.',
	cookie:
		'A small value a site asks a browser to store and send back on later requests, often an opaque session id.',
	oauth:
		'An authorization framework that lets an app act on a user behalf through a token from the provider, without seeing the password.',
	'cache-control':
		'A response header that tells caches whether and how long they may store a reply, and whether it is private to one user.',
	etag:
		'A fingerprint of a response body a server sends, which a client returns in a later request so the server can answer with a cheap 304 if nothing changed.',
	'content negotiation':
		'Serving different representations of the same URL based on request headers such as Accept, for example JSON or HTML.',
	pagination:
		'Splitting a large list into pages, by an offset or, more stably, by a cursor naming the last item seen.',
	'rate limit':
		'A cap on how many requests a client may make in a window, usually answered with a 429 and a Retry-After.',
	// module 51
	deploy:
		'Putting a built version of the software into the environment where it runs and serves traffic.',
	immutable:
		'Unchanging. An immutable artifact or server is replaced rather than edited, so every instance is identical and reproducible.',
	'blue-green':
		'A deploy that runs the old and new versions side by side and flips traffic at once, so a rollback is flipping back.',
	canary:
		'A deploy that sends a small slice of real traffic to the new version first, watches it, and widens only if it looks healthy.',
	'rolling deploy':
		'Replacing running instances of a service a few at a time, so the change is gradual and capacity dips slightly.',
	'infrastructure as code':
		'Describing servers, networks and clusters in versioned files that a tool applies, instead of configuring machines by hand.',
	observability:
		'Being able to ask new questions of a running system from its output, without shipping new code to answer them.',
	telemetry:
		'The data a system emits about itself: metrics, logs, and traces.',
	metric:
		'A number measured over time, such as request rate, error count, or latency percentile, cheap to store and to alert on.',
	log:
		'A timestamped record of an event, with context, used to reconstruct what happened to one request or one process.',
	'distributed tracing':
		'Following one request across services as a tree of timed spans, to find where the time went.',
	'golden signals':
		'The four service health signals: latency, traffic, errors, and saturation.',
	sli:
		'A service level indicator: a measured quantity of service, such as the fraction of requests under a latency bound.',
	slo:
		'A service level objective: a target or range for an indicator, such as 99.9 percent of requests under 300 milliseconds.',
	sla:
		'A service level agreement: an SLO with a contract and a consequence for missing it, a business document as much as an engineering one.',
	'error budget':
		'The failure an SLO allows, such as the fraction of a period a service may be down. Spending it is a decision, and exhausting it means stop and fix.',
	'burn rate':
		'How fast the error budget is being spent, one meaning a steady pace and ten meaning ten times the allowed rate.',
	alert:
		'An automated notification that a condition needs attention, best fired on a user-visible symptom rather than a guessed cause.',
	'on-call':
		'The person whose turn it is to carry the pager and respond first when a service breaks.',
	runbook:
		'The written steps for a known situation, such as how to roll back or fail over, so the response does not depend on one person.',
	postmortem:
		'A blameless account of an incident: what happened, the impact, the timeline, and the changes that would prevent a repeat.',
	incident:
		'A service problem that affects users and needs a coordinated response.',
	mttr:
		'Mean time to recovery: the average time a service is down per incident. Lowering it often cuts total outage more than preventing rare failures.',
	'load shedding':
		'Rejecting some requests early and cheaply when a system is saturated, so the rest can be served instead of everything failing slowly.',
	'feature flag':
		'A switch that turns behavior on or off without a deploy, so shipping code and releasing it are separate steps.',
	'circuit breaker':
		'A guard that stops calling a failing dependency for a while, so the caller does not waste time and the dependency can recover.',
	'market microstructure':
		'The rules and frictions of trading: the order book, the spread, depth, and how an order moves the price.',
	'trade lifecycle':
		'The path of an order from submission through acceptance, fills, and settlement, and the record kept of each step.',
	// system design
	'token bucket':
		'A limiter that holds a bucket of tokens, refills it at a fixed rate, and lets a request through only if it can take a token.',
	'sliding window':
		'A rate limit that counts the requests in the last N seconds by keeping their timestamps, so the window moves with the clock instead of resetting on a boundary.',
	websocket:
		'A connection that stays open after an HTTP upgrade, so the client and server can push small frames to each other without a new request.',
	'vector clock':
		'A set of per-node counters that lets several nodes compare two events and tell whether one caused the other or they were concurrent.',
	'dead letter queue':
		'A side queue for messages a consumer could not process, kept out of the way so one bad message does not block the rest.',
	cardinality:
		'The number of distinct time series a metric produces, which is the product of the value counts of its labels.',
	'time-series database':
		'A store built for append-only samples keyed by a series and a time, compressed and indexed for range reads over time.',
	watermark:
		'A bound on how late data may arrive, so the system can decide when a window is complete and whether a late sample is dropped or placed in the past.',
	'scatter-gather':
		'Sending one query to many shards in parallel and merging their partial results into one answer.',
	outbox:
		'A table written in the same transaction as the data, holding events a relay publishes afterward, so the event cannot be lost or sent without the data.',
	saga:
		'A long transaction split into local steps, each with a compensating action, so a failure is undone by reversing the steps already done.',
	'inverted index':
		'A map from each term to the list of documents that contain it, so a query is a lookup instead of a scan.',
	'posting list':
		'The sorted list of documents that contain one term, with the term frequency and positions, used to answer a query.',
	tokenization:
		'Splitting text into terms, the words the index stores, with language-specific rules about what counts as one word.',
	stemming:
		'Reducing a word to its root so that running, runs, and run all match, which raises recall and can over-reach.',
	'tf-idf':
		'A term score that multiplies how often the term appears in a document by how rare it is across the corpus, so a rare word counts for more.',
	bm25:
		'The standard relevance score, a refinement of tf-idf that saturates term frequency and normalises for document length.',
	'kv cache':
		'The attention state a model keeps for the tokens it has already read, so decoding a new token does not recompute them.',
	'feature store':
		'A shared store of computed features, so one definition serves the backtest and the live path.',
	token:
		'In auth, the signed credential a client presents. In a model, the unit of text it reads and writes.',
	rbac:
		'Role-based access control: permissions grouped into roles, and roles assigned to identities, instead of per-user rules.',
	// module 52
	region:
		'A named geographic area a provider runs data centres in, such as us-east-1, and the unit you pick when you create a resource.',
	'availability zone':
		'A separate group of buildings inside a region, with its own power and network, that a provider treats as one failure domain.',
	'blast radius':
		'How much of a system goes down when one part fails, which is the thing a placement decision actually chooses.',
	'fault domain': 'A part of a system that can fail on its own, such as one zone or one machine.',
	'control plane':
		'The management side of a cloud service: the API and console that create, change, and delete resources.',
	'data plane':
		'The working side of a cloud service: the path your application traffic takes to read and write real data.',
	tenancy:
		'Whether the physical hardware under a resource is shared with other customers or kept for you alone.',
	'multi-tenant':
		'Sharing one physical machine among many customers, with software keeping each one apart.',
	'virtual machine':
		'A software copy of a computer that runs its own operating system on shared hardware.',
	hypervisor:
		'The layer that runs several virtual machines on one physical machine and keeps them apart.',
	'noisy neighbour':
		'Another tenant on the same hardware whose heavy work competes for memory, network, or disk and moves your latency.',
	'api token':
		'A credential a service presents to prove who it is, usually a long random string you can scope and revoke.',
	// module 53
	container:
		'A packaged app and its dependencies that run on a shared host kernel, started in a second or two.',
	'container image':
		'The frozen file that holds a container: the app, its libraries, and the settings, the same bytes everywhere.',
	serverless:
		'Running code without managing a server: the provider starts copies on demand, scales them, and bills per use.',
	autoscaling:
		'Adding or removing copies of a service automatically as load changes, so you do not provision for the peak.',
	'cold start':
		'The delay when a platform must start a fresh copy of your code before it can answer the first request.',
	'provisioned concurrency':
		'Keeping some copies of a function warm in advance, so you pay a little all the time to avoid a cold start.',
	'warm start':
		'A request that lands on a copy that is already running, so it skips the cold-start delay.',
	'scale to zero':
		'Running no copies when there is no traffic, which is what makes a serverless service free when it is idle.',
	instance:
		'One running copy of a compute resource, whether that is a virtual machine, a container, or a function.',
	orchestration:
		'Software that decides where containers run, restarts the ones that fail, and scales them, such as Kubernetes.',
	// module 54
	durability:
		'The chance your data is not lost over a period, usually stated as a number of nines over a year.',
	availability:
		'The chance a system can be reached and answers right now, which is a different promise from not losing the data.',
	'storage class':
		'A tier of object storage, trading a lower storage price for slower or rarer access and a minimum storage duration.',
	'block storage':
		'A virtual disk attached to one machine, with fast random reads and writes, what a database runs on.',
	'file storage':
		'A shared network filesystem several machines can mount at once, so they see the same files.',
	'erasure coding':
		'Splitting data into fragments plus parity, so any large enough subset rebuilds the whole, storing protection for less space than full copies.',
	redundancy:
		'Keeping more than one copy of data, or fragments that can rebuild it, so one failure does not lose it.',
	egress:
		'Data leaving a provider to the internet, which is billed on most providers and free on Cloudflare R2.',
	'retrieval fee':
		'A charge for reading data out of a cold storage tier, on top of the storage price.',
	// module 55
	vpc:
		'A private network you define inside a cloud provider, with your own address range, that the internet cannot reach directly.',
	subnet:
		'A slice of a private network pinned to one zone, marked public or private to decide whether the internet can reach it.',
	'internet gateway':
		'The door between a private network and the internet, attached to the subnets you want reachable.',
	'nat gateway':
		'A gateway that lets machines in a private subnet make outbound connections while blocking inbound ones.',
	'security group':
		'A set of rules deciding which traffic is allowed in and out of a machine or subnet, the cloud firewall.',
	dns:
		'The Domain Name System: the service that turns a name into an address, and the first place traffic can be steered.',
	'private link':
		'A private address for a managed service, or a private connection between two networks, so traffic skips the open internet.',
	anycast:
		'Advertising one address from many locations so each user reaches the nearest one, the trick behind a global edge network.',
	// module 56
	'relational database':
		'A store of rows in tables that can be filtered and joined, answering an ad-hoc query with a plan the engine chooses.',
	'wide-column store':
		'A store that spreads a huge table across many machines by key, built for enormous write volume and range scans.',
	'data warehouse':
		'A columnar store built for wide scans and aggregations over history, fast at summing and slow at fetching one row.',
	'search index':
		'A store built for free-text queries and relevance ranking, whose job is to rank matches, not to be exact.',
	'connection pool':
		'A set of open database connections reused across requests, so each request does not pay for a new one over the network.',
	consistency:
		'What a read is allowed to see: the latest write, or a value that may be a moment behind.',
	'source of truth':
		'The one store that holds the correct value, which every cache and replica is only a copy of.',
	// module 57
	'message broker':
		'The system in the middle of a queue: it accepts produced messages, stores them, and hands them to consumers on request.',
	'pub/sub':
		'Publish-subscribe: a producer publishes to a topic and every subscriber gets a copy, instead of one consumer taking each message.',
	topic:
		'A named channel in a publish-subscribe system. In a log, the topic is split into partitions, and each holds its own ordered messages.',
	'consumer group':
		'A set of consumers that share one topic: each partition goes to exactly one member, so the group scales by adding members up to the partition count.',
	'event bus':
		'A publish-subscribe channel with routing rules, so an event of a given type reaches the targets subscribed to that type.',
	'stream processing':
		'Computing over a stream as it arrives, such as a windowed count or a join, instead of reading a stored batch after the fact.',
	'at-most-once':
		'A delivery guarantee that sends a message without retrying, so it may be lost but is never delivered twice.',
	'idempotency key':
		'A unique value carried with a message and stored with its effect, so a redelivery is recognised as a repeat and changes nothing.',
	'log offset':
		'A consumer position in an append-only log, a number that marks how far that consumer has read. Each consumer keeps its own.',
	'fan-out':
		'One message delivered to many subscribers, the pattern publish-subscribe provides and a plain work queue does not.',
	// module 58
	authentication:
		'Proving an identity, such as a password plus a code from a device, so the system knows who is making a request.',
	authorization:
		'Deciding what an authenticated identity may do, such as whether this role may delete this resource. A separate decision from who the caller is.',
	iam: 'Identity and access management: the system that holds identities, roles, and policies and enforces them on every request.',
	principal:
		'An identity a policy can be written about: a user, a group, a service account, or a role being assumed.',
	'service account':
		'An identity for a workload rather than a person, so a service can call another service or an API without a human login.',
	'least privilege':
		'Granting an identity only the permissions its job needs and nothing more, so a leaked credential has a small blast radius.',
	'secret store':
		'A managed service for credentials: encrypted at rest, access-controlled, versioned, and audited, so a secret never lives in code or config.',
	'secret rotation':
		'Replacing a credential on a schedule or on demand, so a leaked copy is already stale by the time anyone finds it.',
	'workload identity':
		'Letting a workload prove who it is through the platform it runs on, such as Kubernetes or a CI system, so the cloud issues short-lived credentials and no long-lived key is stored.',
	'short-lived credential':
		'A temporary credential that expires in minutes or hours, the safe alternative to a long-lived key that must be stored and protected forever.',
	federation:
		'Two systems trusting each other through a signed token from an identity provider, instead of copying accounts or sharing a password.',
	'identity provider':
		'The system that authenticates a user or workload and issues a signed assertion the cloud is configured to trust.',
	'zero trust':
		'Making every request prove identity and be authorized, on the assumption the network is hostile, so being inside the perimeter buys nothing.',
	// module 59
	'structured log':
		'A log line written as named fields rather than a sentence, so it can be queried and aggregated by field instead of parsed by eye.',
	counter:
		'A metric that only goes up, such as requests served or errors raised. You alert on its rate of change, not its value.',
	gauge:
		'A metric that goes up and down, such as queue depth or memory in use, where the current level is the thing you watch.',
	sampling:
		'Keeping a fraction of a high-volume signal, such as traces, instead of all of it, so cost stays bounded while enough detail remains.',
	aggregation:
		'Combining many samples into a summary, such as a rate, a sum, or a percentile over a window, which is how a metric becomes a chart.',
	span:
		'One timed unit of work inside a trace, with a start, a duration, and a parent. A trace is the tree of spans for one request.',
	'trace context':
		'The identifiers carried in a header from one service to the next, so each span can name its parent and the parts rejoin into one trace.',
	'symptom-based alert':
		'An alert that fires on something a user would notice, such as failing requests, rather than on a guessed cause such as high CPU.',
	'configuration as code':
		'Keeping the settings a system runs with in versioned files, reviewed and rolled back like code, instead of changed by hand in a console.',
	// module 60
	rpo:
		'Recovery point objective: how much data you may lose, measured as the age of the newest copy you can restore to.',
	rto:
		'Recovery time objective: how long the service may be down, from the failure to serving traffic again.',
	backup:
		'A copy of data you can restore from, ideally held where the running system cannot delete it.',
	restore:
		'Bringing data back from a backup, a separate skill from taking the backup and the only one that counts in an incident.',
	'health check':
		'A probe that asks whether a component is answering, used to route traffic away from a failed instance or to trigger a failover.',
	'active-passive':
		'A redundant pair where one instance serves and a standby waits, promoted only when the primary is lost.',
	'active-active':
		'A redundant pair where several instances all serve at once, so a loss lowers capacity rather than stopping the service.',
	'disaster recovery':
		'The plan and the machinery for bringing a service back after a large failure such as a lost region.',
	'chaos engineering':
		'Breaking things on purpose, in a controlled way, to find out whether the redundancy and the failover actually work.',
	'game day':
		'A rehearsed failure, with the people who would respond to a real one, so the plan meets reality before an incident does.',
	// module 61
	ingress:
		'Data coming in to a cloud, usually free. The trap is that the free direction is in and the billed direction is out.',
	idle:
		'Capacity paid for and not used, such as a server running near empty. It is charged whether or not it works.',
	tiering:
		'Moving data between storage classes by how often it is read, so an archive class stores cold data at a fraction of the hot price.',
	'reserved instance':
		'A commitment to a year or more of compute in exchange for a lower hourly price, cheaper per hour and worse if the size was guessed wrong.',
	'spot instance':
		'Spare capacity sold at a deep discount, reclaimable at short notice, fit for an interruptible job and wrong for a database.',
	rightsizing:
		'Matching an instance to the work it does, so an over-provisioned instance is not idle capacity with extra steps.',
	'data gravity':
		'The tendency of data to attract the services that read it, so moving data is expensive and the compute should go where the data already is.',
	'cost allocation':
		'Attributing a bill to the teams, services, or features that caused it, usually through tags, so the cost has an owner and a fix.',
	'unit-economics':
		'Cost per request, per user, or per transaction. A total that grows is fine if the unit cost falls with scale, and a problem if it rises.',
	// module 63
	pacelc:
		'A rule that extends CAP: if the network is partitioned, choose between availability and consistency; else, in normal operation, choose between latency and consistency.',
	'read-your-writes':
		'A consistency promise that a user sees their own writes after making them, without promising that everyone else does.',
	'pipeline depth':
		'How many stages a pipeline has, so several operations are in flight at once. More depth does more work per second with less area, at the cost of latency and hazard handling.',
	// module 64
	'leaky abstraction':
		'A promise to hide some detail that stops holding when the detail underneath forces itself on you, such as a remote call that is slow or a cache that misses.',
	virtualization:
		'Hiding the physical machine behind a layer of software, so a host can run several isolated guests. It hides the hardware until a shared resource is contended.',
	// module 65
	'back-of-envelope':
	'A rough estimate from a few known numbers, kept to one significant figure, to find the order of magnitude before any design is chosen.',
	'non-functional requirements':
		'The requirements that are not the features: scale, latency, availability, consistency, durability, and cost. They decide the architecture.',
	// module 66
	bit:
		'The smallest unit of information, a single 0 or 1, held in hardware as a voltage above or below a threshold.',
	byte:
		'Eight bits, the unit a machine usually addresses and moves together.',
	// runtime track (63 to 66)
	compiler:
		'A program that reads a program and writes a faster or smaller one for a target machine. It does its work before the program runs.',
	tensor:
		'A multi-dimensional array of numbers, the unit of data in machine learning math. A scalar, a vector, and a matrix are all tensors.',
	executable:
		'A program in a form a machine can run, after the compiler has translated it and the linker has finished.',
	jit:
		'Just-in-time compilation: compiling while the program is running, so the compiler sits inside the runtime instead of finishing at build time.',
	'ahead-of-time':
		'Compiling the whole program before it runs, so the runtime is left with little more than a launcher.',
	accelerator:
		'A device built to speed up one kind of work, such as a GPU or a TPU, separate from the main CPU and often with its own memory.',
	buffer:
		'A handle to a block of data on a device. It carries the shape, the data type, and where the data lives, but not the data itself.',
	pjrt:
		'The uniform device interface a framework calls to reach an accelerator, with a device-specific plugin behind it. It is defined in C so the two sides can be built separately.',
	plugin:
		'The device-specific half of an interface: it implements the interface on one side and drives one piece of hardware on the other.',
	hlo:
		'High-level operations, the intermediate form XLA lowers a model graph into and then optimizes, a small typed set of array operations.',
	donation:
		'Handing a buffer to an operation and giving up the right to use it, so the operation can write its result into the same memory instead of a new buffer.',
	'external reference':
		'Lending a device buffer to another component so it can be used without a copy, while a reference count keeps the memory alive.',
	'reference count':
		'A tally of how many holders share a piece of memory. The memory is freed when the count falls to zero, which is what makes sharing safe without copying.',
	async:
		'Asynchronous: starting work and returning before it finishes, so the caller can do other things while a device works. The caller blocks only when it needs the result.',
	'shape specialization':
		'Compiling a program for the concrete sizes of the arrays it will use, so the compiler can pick kernels and plan memory exactly. A different size is a different shape and needs a new compile.',
	sharding:
		'Splitting a program and its data across many devices so one computation runs in parallel, each device holding a slice.',
	collective:
		'An operation a group of devices runs together, such as all-reduce, which combines a value from every device. It finishes only when the last device in the group arrives.',
	'all-reduce':
		'Combining a value from every device into one total and giving that same total to every device. It is built from a reduction followed by a broadcast.',
	spmd:
		'Single program, multiple data: the same program runs on every device, each on its own slice of the data, with no per-device branching.',
	'systolic array':
		'A grid of small multiply-and-add units wired so values flow from one to the next, accumulating as they go. It is the shape of a dense matrix multiply in silicon.',
	tpu:
		'A tensor processing unit, an accelerator built around a grid for dense matrix math and joined to its peers by a fast interconnect for collectives.',
	tfrt:
		'The TensorFlow Runtime, the execution layer under the graph that schedules operations and dispatches each to its kernel on the device.',
	instrumentation:
		'The loop that turns a raw counter into a signal: collect the numbers, compare them to a rule, export them as a metric, and alert when they diverge.',
	percentile:
		'A value in a distribution that a given share of events fall below or above, such as the p99, which 99 percent of events beat. It exposes the tail an average hides.',
	'operator fusion':
		'Combining several operations into one kernel so the data between them never goes to memory. The arithmetic is unchanged; the trips to memory are removed.',
	'memory space':
		'A named place memory can live, such as on one device or reachable across devices. A buffer is described by where it lives as well as what it holds.',
	'littles law':
		'The amount of work in a system equals the rate it arrives times the time each item spends in it. It is why queue depth alone does not measure load.',
	borg:
		'A cluster scheduler that places jobs across a fleet of machines, shares each machine between jobs, and enforces a quota between teams.',
	// compiler internals (the runtime track teaches XLA, HLO, and what sits below)
	xla:
		'The compiler behind JAX and parts of TensorFlow: it lowers a model graph, optimizes it, and emits a program for one device.',
	stablehlo:
		'The portable, versioned operation set a framework emits, so the framework and the compiler can change on their own schedules.',
	mlir:
		'A toolkit for building compilers around reusable intermediate representations, which XLA and its backends use.',
	llvm:
		'A compiler backend that lowers a program to machine code, used here for the CPU device path.',
	'hlo op':
		'One operation in HLO: a single typed array operation such as an elementwise add, a reduce, or a convolution.',
	layout:
		'The order in which the elements of a tensor sit in memory, which the compiler chooses so the device reads them well.',
	fusion:
		'See operator fusion.',
	aot:
		'See ahead-of-time.',
	'graph optimization':
		'Rewriting a graph before it runs to drop redundant work and combine operations, so the executor gets a cheaper plan.',
	'graph executor':
		'The runtime layer that runs a compiled graph: it finds the operations whose inputs are ready and dispatches each to a kernel.',
	grappler:
		'The graph optimizer in TensorFlow, which rewrites a graph before it runs and fuses operations such as a convolution, a bias add, and an activation.',
	// device and buffer internals
	'device kernel':
		'The compiled routine a device runs for one operation, the unit a runtime dispatches when its inputs are ready.',
	'device memory':
		'The memory attached to an accelerator, separate from the host and small, which the whole computation has to fit in.',
	'pjrt client':
		'The object a framework holds for one backend, which lists the devices, describes the memory spaces, and compiles and runs programs.',
	'pjrt buffer':
		'The handle PJRT hands across its boundary, naming a block of device memory by its shape, its type, and its place.',
	interconnect:
		'The fast link that joins the chips in a cluster, over which collectives move their data.',
	// the stack underneath the runtime (75 to 76)
	borgmon:
		'The early monitoring system that collected counters from jobs and evaluated rules over them, before Monarch.',
	monarch:
		"The planet-scale time-series database behind Google's monitoring, the successor to Borgmon, holding fleet metrics and answering queries over them.",
	colossus:
		'The distributed filesystem under many Google services, the successor to the Google File System, holding huge files across many machines with replication.',
	spanner:
		'A globally distributed database that keeps data strongly consistent across regions by ordering transactions with synchronized clocks.',
	dremel:
		'An interactive query engine over huge datasets, scanning a columnar layout so an ad-hoc query returns in seconds.',
	'google file system':
		'The early distributed filesystem behind Google, built for huge files across many machines, later replaced by Colossus.',
	blaze:
		"The internal build system at Google, the ancestor of the public Bazel, which reads a declared graph of targets.",
	bazel:
		'The public build system descended from Blaze: it reads a declared graph of targets and rebuilds only the parts whose inputs changed.',
	piper:
		"The central version control at Google, holding the whole monorepo in one history.",
	copybara:
		'A tool that exports a filtered, one-way copy of an internal source tree to a public repository.',
	'one-way mirror':
		'A publication from an internal tree to a public one where changes flow one way, so the public tree trails the source.',
	// design components
	'distributed cache':
		'A cache spread across many machines with partitioning and replication, so capacity and throughput grow past one server.',
	'distributed log':
		'An append-only, partitioned log that many consumers read independently and each can replay from its own offset.',
	'stream processor':
		'A system that computes over unbounded event streams with windows and joins and produces live aggregates.',
	'batch engine':
		'A system that processes a bounded dataset in parallel across a cluster, the workhorse for large offline jobs.',
	'change data capture':
		'Reading a database change log and republishing each change as an event, so a derived store stays in sync without dual writes.',
	'graph database':
		'A store that keeps nodes and edges and walks relationships directly, answering multi-hop queries a join-heavy database handles poorly.',
	'object store':
		'A store that keeps whole blobs under a key, reached over HTTP, durable and cheap, with no database in the path.',
	'rate limiter':
		'A component that caps how many requests a client may make in a window, protecting a shared resource and enforcing a quota.',
	'coordination service':
		'A small, strongly consistent cluster that holds membership, configuration, and leader election, the base a consensus system builds on.',
	'distributed lock':
		'A lock that works across machines, held with a lease and a fencing token, so one worker owns a critical section at a time.',
	'id service':
		'A service that mints unique, roughly time-ordered identifiers across many nodes without a central round trip.',
	'workflow engine':
		'A system that runs long, multi-step processes as code that survives crashes and retries, so a business flow needs no hand-rolled state machine.',
	'service mesh':
		'A proxy beside each service that handles service-to-service traffic, mutual TLS, retries, and telemetry without changing the application code.',
	'olap warehouse':
		'A columnar store built for large analytical scans and aggregations, answering over-all-history questions a row store does badly.',
	'vector database':
		'A store that keeps embedding vectors and finds the nearest ones to a query, the index behind semantic search and retrieval.',
	'secret manager':
		'A managed service that stores and injects credentials and keys with access control, versioning, and rotation.',
	'identity and access management':
		'The system that authenticates users, issues tokens, and authorizes what they may do, the one trusted source of identity.',
	'observability stack':
		'The tooling that collects metrics, logs, and traces and lets you query them and alert on them.',
	'notification gateway':
		'A service that fans one message out to push, email, SMS, and in-app channels through provider APIs, with per-channel retries.',
	// design patterns
	partitioning:
		'Splitting data across many nodes so no single machine holds the whole set, and choosing a key that spreads the load and the queries.',
	'consistency model':
		'A named promise about what a reader sees, such as strong or eventual, so a caller knows what it may assume.',
	'leader election':
		'Choosing one node to coordinate and detecting when it stops, using heartbeats, leases, or a generation number.',
	idempotency:
		'Making an operation safe to repeat, so a retry or a redelivery cannot apply it twice.',
	'event sourcing':
		'Storing state as an append-only sequence of events and deriving the current state by replaying them.',
	cqrs:
		'Command query responsibility segregation: separating the write model from one or more read models, each shaped for its own query.',
	'caching strategy':
		'Where a cache sits and who fills it, such as cache-aside, read-through, write-through, or write-behind.',
	'cache invalidation':
		'Deciding when a cached value is stale and removing or refreshing it, the hard half of caching.',
	'cache stampede':
		'Many callers rebuilding the same expired entry at once, which a lock, a lease, or stale-while-revalidate prevents.',
	'hot key':
		'A few keys that take most of the traffic, spread or replicated so one shard does not melt.',
	'read replica':
		'A follower that serves reads to lift read throughput and cut latency, at the cost of a little replication lag.',
	'materialized view':
		'A stored result of an expensive query, kept up to date so reads are cheap.',
	bulkhead:
		'Isolating pools of resources so one failing workload cannot exhaust the rest.',
	retry:
		'Trying a failed call again, usually after a growing, jittered delay, with a cap so retries do not become the outage.',
	timeout:
		'A bound on how long a call may take, after which it is abandoned so a slow dependency cannot hold the caller forever.',
	deadline:
		'The absolute time a call or a request must finish by, carried down a call chain so every step knows the budget left.',
	'lsm tree':
		'A write path that buffers changes in memory and merges them into sorted files on disk, good for heavy writes at the cost of read work.',
	'multi-region':
		'Placing data and compute in several regions so readers are close and the loss of one region is survivable.',
	// design sub-terms
	'cache-aside':
		'A caching pattern where the application reads from the cache, and on a miss reads the database and fills the cache itself.',
	'read-through':
		'A cache that loads a missing value from the database on its own and then hands the caller the value.',
	'write-through':
		'A cache that writes to the cache and the database together, so the cache is never ahead of the store.',
	'write-behind':
		'A cache that acknowledges a write and flushes it to the database later, trading durability for speed.',
	'stale-while-revalidate':
		'Serving a slightly stale cached value while refreshing it in the background, so a caller never waits on the refresh.',
	'thundering herd':
		'Many clients hitting a system at once because a shared resource expired or restarted, which jitter and locks spread out.',
	'fencing token':
		'A number that rises with each lock grant, which a store checks so a stalled holder cannot write after its lease has passed.',
	lease:
		'A grant with an expiry, so a holder that dies does not keep it forever and the system can hand it to another.',
	'bloom filter':
		'A small, probabilistic set that answers either that a value is definitely absent or that it may be present, used to skip work.',
	embedding:
		'A list of numbers that stands for a piece of text, image, or item, placed so similar things land close together.',
	'nearest neighbour':
		'The stored vectors closest to a query vector, found by a similarity search over an embedding index.',
	mtls:
		'Mutual TLS: both sides of a connection present a certificate, so a service proves its identity to another.',
	sidecar:
		'A helper process that runs beside a service and adds a cross-cutting job, such as proxying traffic or collecting telemetry.',
	ledger:
		'A record of money movements, where each entry is appended and a balance is the sum of the entries.',
	overselling:
		'Selling more stock than exists, the failure a reservation or an atomic decrement prevents.',
	'log-structured merge':
		'A write path that buffers changes in memory and merges them into sorted files on disk, good for write-heavy workloads.',
	compaction:
		'Merging several files or log segments into fewer, dropping overwritten and deleted records to reclaim space.',
	tombstone:
		'A marker that a record was deleted, kept until compaction so the deletion is not lost.',
};

export function define(term: string): string | null {
	return GLOSSARY[term.trim().toLowerCase()] ?? null;
}
