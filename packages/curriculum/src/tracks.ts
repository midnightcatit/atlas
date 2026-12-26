import type { Track } from './types';

/**
 * The spine, bottom up. A module assumes the ones above it. `level` is the band
 * a track belongs to, and the order of the array is the dependency order the
 * site renders. Add a topic here first; the map, nav, and progress follow.
 */
export const tracks: Track[] = [
	{
		id: 'track-0',
		slug: 'on-ramp',
		index: 0,
		title: 'On-ramp',
		level: 'foundations',
		lede: 'For the reader who has never written a program. Six short modules on what a computer does, what a program is, memory, networks, servers, and latency, in plain words and with real numbers. Each one ends at the module where the idea gets real, so read these first if module 06 looks like a wall.',
		modules: [
			{
				id: '00',
				slug: 'what-a-computer-does',
				title: 'What a computer does',
				summary: 'Input, rules, and output, and how a light switch becomes a decision.',
				languages: [],
				status: 'built',
				quantLens:
					'Every order a firm sends is a rule being followed at full speed, and the machine is literal: a rule that is wrong is wrong quickly.',
			},
			{
				id: '01',
				slug: 'what-a-program-is',
				title: 'What a program is',
				summary:
					'A program is a list of exact steps in order, written in a human language first and translated for the machine.',
				languages: [],
				status: 'built',
				quantLens:
					'A trading strategy is a program, and reading one starts with seeing a list of exact steps rather than a conversation.',
			},
			{
				id: '02',
				slug: 'memory',
				title: 'Memory: the numbered shelf',
				summary:
					'A program stores a value at an address and loads it back later, and the farther the shelf, the longer the wait.',
				languages: [],
				status: 'built',
				quantLens:
					'A cache miss on the hot path is a memory read, so the distance to the shelf is the first number that decides speed.',
			},
			{
				id: '03',
				slug: 'what-a-network-is',
				title: 'What a network is',
				summary:
					'Two machines with addresses passing numbered envelopes, and why a network is a postal service rather than a wire you own.',
				languages: [],
				status: 'built',
				quantLens:
					'Market data arrives as packets and an exchange answer is a round trip, so the envelope is the unit of every remote cost.',
			},
			{
				id: '04',
				slug: 'what-a-server-is',
				title: 'What a server is',
				summary:
					'A server is a program that waits for asks and answers them, on a machine that stays on and has an address.',
				languages: [],
				status: 'built',
				quantLens:
					'A gateway is a server waiting on asks, and its queue is where a slow strategy turns into a missed fill.',
			},
			{
				id: '05',
				slug: 'what-latency-is',
				title: 'What latency is, and why it matters',
				summary:
					'Latency is the wait for one request, throughput is the crowd, and quick enough is a deadline with real numbers behind it.',
				languages: [],
				status: 'built',
				quantLens:
					'Every latency budget is this idea with a deadline attached: one ask end to end, and the worst asks decide whether you were in time.',
			},
		],
	},
	{
		id: 'track-1',
		slug: 'foundations',
		index: 1,
		title: 'Foundations',
		level: 'foundations',
		lede: 'The ground floor. A bit as a voltage, a gate as a switch, and how switches compose into something that computes. Everything above rests here, so a gap here shows up everywhere.',
		modules: [
			{
				id: '06',
				slug: 'bits-and-gates',
				title: 'Bits and gates: from a switch to a working machine',
				summary:
					'How a voltage becomes a bit, how transistors become gates, and how gates compose into an adder and a latch that holds state.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'Every latency number you will ever quote is counts of these switching events at a clock, so the clock period and the gate delay set the floor.',
				why: [
					'Everything above rests on this floor, so a gap here shows up everywhere. The clock period set by a gate delay is the unit every later latency number is quoted in.',
					'The trade is made once, in the gates: a wire is treated as a clean boolean, and the price is delay and power. That is why a faster clock costs more power and why frequency stalled.',
					'NAND is the unit because it is universal, so a process can optimize one cell and let synthesis build the rest. The lab builds each layer from the one below it for the same reason.',
					"You meet it when a cache miss is quoted as a couple hundred cycles: the cycle is this module's unit, and the carry chain is the depth the clock has to cover.",
				],
			},
			{
				id: '07',
				slug: 'combinational-logic',
				title: 'Boolean algebra and combinational logic',
				summary:
					'Truth tables, simplification, decoders and multiplexers, and why a circuit with no clock is just a function.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'The decision logic in a matching rule or a risk check is combinational logic, and its depth sets how late in the cycle it can resolve.',
				why: [
					'A circuit with no state is a function, so two designs can compute the same thing and differ hugely in speed. What matters is not what they compute but how many gates deep the answer is.',
					'The craft is shrinking the function, because the raw truth table doubles with every input. Boolean algebra and the Karnaugh map are two ways to find a smaller expression, and smaller means fewer gates, less power, and a shorter chain.',
					'The trade is area against depth, the same one carry lookahead made: fewer levels is faster and wider, fewer gates is smaller and deeper. Synthesis searches that space only if you tell it what you want.',
					'You meet it on the fast path, where a risk check or a routing decision is a pure function of the incoming message, and its depth is a hard part of the latency budget.',
				],
				requires: ['06'],
			},
			{
				id: '08',
				slug: 'sequential-logic',
				title: 'Sequential logic: clocks, latches, flip-flops, state machines',
				summary:
					'Feedback, why a clock exists, setup and hold, metastability, and finite state machines as the skeleton of control.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'A protocol state machine in a feed handler is a clocked FSM, and a missed timing constraint is a dropped message under load.',
				why: [
					'The clock exists to make a large design tractable: state changes only on an edge, so every part updates together and timing reduces to one question, is the data ready before the edge and still there after.',
					'The edge-triggered flip-flop beats a transparent latch for exactly that reason: a latch lets a change ripple through several cells in one gulp, and the timing becomes impossible to bound.',
					'The trade is latency for safety at every clock-domain crossing: a synchronizer spends at least two destination clocks to make a metastable value settle, and that is a real number on a hot path.',
					'You meet it when a design runs one clock everywhere it can, because every crossing is a tax in nanoseconds you cannot wish away.',
				],
				requires: ['07'],
			},
			{
				id: '09',
				lab: '09-number-systems',
				slug: 'arithmetic-circuits',
				title: 'Number systems and arithmetic circuits',
				summary:
					"Two's complement, overflow, fixed point, adders, comparators, and multipliers. How arithmetic is actually built.",
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'Pricing and position math is integer and fixed point on the fast path, and knowing where overflow bites is the difference between a check and a bug.',
				why: [
					"The bits carry no meaning on their own, so the convention is yours to define and yours to defend. Two's complement is chosen because it makes subtraction the same hardware as addition, and fixed point because the same inputs produce the same bits on every machine.",
					'The machine adds bits and does not check what you meant, so overflow is where a wrong convention turns into a wrong price. The overflow flag is nearly free once the adder exists, which is why you check rather than hope.',
					'The trade is area for depth again: a ripple carry is linear, a carry lookahead is logarithmic, and a multiplier is a grid of ANDs and a tree of adders. Depth is the budget.',
					'You meet it in trading, where price and quantity are integers or fixed point, and determinism across two machines is worth more than the range floating point buys.',
				],
				requires: ['07', '08'],
			},
			{
				id: '10',
				lab: '10-isa',
				slug: 'instruction-set-architecture',
				title: "Instruction set architecture: the machine's contract",
				summary:
					'Registers, the ISA as an interface, addressing modes, and the split between what the ISA promises and how it is implemented.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'The ISA decides what is cheap: a load, a branch, an atomic. Latency work is steering the compiler to the cheap instructions.',
				why: [
					'The contract exists so software and hardware can change independently: a program built years ago still runs on a new chip because the promise did not move, only the machinery underneath was rebuilt.',
					'The line is what makes an implementation free to improve without breaking software. Blur it and an optimization becomes a compatibility disaster.',
					'The trade shows in the encoding: fixed-length instructions are trivial to fetch and decode but waste space, variable-length pack more in but make the decoder complex and the next address unknown.',
					'You meet it when a binary keeps running on a chip decades newer, and when the instruction mix tells you loads and branches dominate before you open a profiler.',
				],
				requires: ['08', '09'],
			},
			{
				id: '11',
				lab: '11-pipeline',
				slug: 'microarchitecture',
				title: 'Microarchitecture: pipelines, hazards, out of order',
				summary:
					'Fetch, decode, execute, the pipeline, hazards, forwarding, branch prediction, speculation, and why IPC is not clock speed.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'A mispredicted branch on a hot path costs more than the arithmetic around it, which is why branchless code shows up in tight loops.',
				why: [
					'A pipeline exists because an instruction uses different parts of the chip at each step, so running one at a time leaves most of the machine idle. It raises throughput, not the speed of any single instruction.',
					'The catch is that instructions now interfere, so the hardware forwards results, stalls when it cannot, and guesses branches. The work is keeping the overlap correct, not making one instruction faster.',
					'The trade is depth against penalty: a deeper pipeline raises the clock but makes every hazard and misprediction cost more to unwind, which is why the clock-rate race ended and effort moved to IPC.',
					'You meet it when a mispredicted branch costs ten to twenty cycles, which is why a hard-to-predict branch is worth removing and branchless code shows up in tight loops.',
				],
				requires: ['10'],
			},
			{
				id: '12',
				lab: '12-cache',
				slug: 'memory-hierarchy',
				title: 'The memory hierarchy: caches, locality, the latency gap',
				summary:
					'The gap between a register and DRAM, caches as the fix, locality, associativity, replacement, and the numbers that define performance work.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'The single most useful table in the field: if a cache miss costs a hundred cycles and a branch a fraction of that, layout beats cleverness.',
				why: [
					'A cache is a bet that the data just used, or the data next to it, is the data used next. The bet pays because programs reuse values and touch nearby bytes, so a small copy catches most reads.',
					'The trade is size for speed at every rung, and the design is a ladder a read walks down only as far as it must. The gap between a register and DRAM is the single most important number in performance work.',
					'Associativity exists to absorb the collisions a single slot cannot, at the cost of comparators and a replacement decision. The rule of thumb is that doubling associativity buys about what doubling the size buys, up to four ways.',
					'You meet it when a loop is slower than its arithmetic suggests: the question is almost always which plateau the working set has fallen onto, and layout beats cleverness.',
				],
				requires: ['11'],
			},
			{
				id: '13',
				lab: '13-vm',
				slug: 'virtual-memory',
				title: 'Virtual memory: pages, TLB, protection',
				summary:
					'Address translation, page tables, the TLB, faults, and how the OS gives every process its own machine.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'Page faults and TLB misses on a hot path are outages, which is why latency systems pre-fault, pin memory, and use huge pages.',
				why: [
					'The indirection exists for three reasons at once: relocation, so a program need not know where it sits; protection, so two processes cannot read each other; and a larger address space than the machine has.',
					'The cost is a translation on every access, so a cache of translations, the TLB, is what makes it cheap. A miss sends the hardware on a page walk, and a walk on a cold cache can cost several DRAM trips.',
					'The trade is page size against waste: huge pages cover far more memory with the same entries, but a huge page is all-or-nothing and needs a contiguous block of physical memory, which is why the kernel does not use them everywhere.',
					'You meet it in a latency process that pre-faults and pins its buffers, because a fault in the middle of a trade is a missed market.',
				],
				requires: ['12'],
			},
			{
				id: '14',
				lab: '14-io',
				slug: 'storage-and-io',
				title: 'Storage and I/O: disks, SSDs, DMA, buses',
				summary:
					'Persistence, the I/O path, interrupts versus polling, DMA, and the cost of crossing from CPU to device.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'Any path that touches a device is orders of magnitude slower than one that does not, so the first move is always to keep it off the hot path.',
				why: [
					'Once you cross to a device, the speed of the CPU stops mattering, so the skill is not speed but avoidance: keep the crossing off the fast path, cross in bulk when you must, and let the slow part run while the fast part works.',
					'Interrupts and DMA exist so the CPU does not idle during the wait: the device raises an interrupt when done, and a DMA engine moves the bytes without the CPU touching each one.',
					'The trade between polling and interrupts is CPU against latency, and both ends are legitimate: a latency loop polls a pinned core, a busy server takes interrupts.',
					'You meet it when the same file read is fast the second time: the page cache is the only fast I/O, which is why caching is the first move before any hardware change.',
				],
				requires: ['13'],
			},
		],
	},
	{
		id: 'track-2',
		slug: 'systems',
		index: 2,
		title: 'Systems',
		level: 'systems',
		lede: 'The machine with an operating system and a network on top. This is where the abstractions you use every day actually live, and where their costs are set.',
		modules: [
			{
				id: '15',
				lab: '15-operating-system',
				slug: 'operating-system',
				title: 'The operating system: processes, threads, scheduling, syscalls',
				summary:
					'The kernel boundary, context switches, the scheduler, and what a system call really costs.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'A scheduler preemption on a latency thread is a spike, which is why trading processes pin cores and avoid the kernel on the hot path.',
				why: [
					'The kernel boundary exists for protection: user code cannot execute privileged instructions or reach kernel memory, so a bug in one program cannot corrupt another or the machine. Isolation is the page table and the privilege bit doing the work, not politeness.',
					'The cost of the whole field of low-latency computing is the cost of the doors, the system calls. A single crossing can cost far more than the work it interrupts, which is why so much work goes into avoiding them.',
					'The trade between a thread switch and a process switch is the price of a cold TLB: threads share a page table, processes do not, so a process switch flushes translations the TLB was holding.',
					'You meet it when a latency thread is pinned to its own core, because a time slice is measured in milliseconds while the work is measured in microseconds.',
				],
				requires: ['13', '14'],
			},
			{
				id: '16',
				lab: '16-concurrency-and-memory-model',
				slug: 'concurrency-and-memory-model',
				title: 'Concurrency and the memory model',
				summary:
					'Threads, data races, atomics, fences, the C++ and Rust memory models, and what happens-before buys you.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'A lock-free queue between a feed thread and a strategy thread is only correct if the ordering is right, and the bug is invisible in tests.',
				why: [
					'The memory model exists because a data race is undefined, not merely unpredictable. The compiler and the CPU are both allowed to move, merge, and delete memory operations, so the program can print a value no interleaving of the source could produce.',
					'The whole model is one relation, happens-before, and an atomic operation is how you create it across threads. A release store publishes everything written before it, and an acquire load that sees the store makes it all visible.',
					'The trade is cost against strength: a relaxed atomic is close to a plain access, a sequentially consistent read-modify-write on a contended line is orders of magnitude more, because it serializes the line across cores.',
					'You meet it in the single-producer single-consumer ring, where a release store of the producer index and an acquire load of it are the whole contract, and getting the pairing wrong is a lost message.',
				],
				requires: ['15'],
			},
			{
				id: '17',
				lab: '17-systems-programming',
				slug: 'systems-programming',
				title: 'Systems programming in C and Rust',
				summary:
					'Manual memory, ownership, RAII, undefined behaviour, and why these two languages own the low-latency world.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'The hot path is written here, so control over allocation, layout, and the generated code is the job.',
				why: [
					'The decision is who frees the memory and when, and everything else follows from it. C trusts you and keeps no record; Rust keeps the record in the type system, so a program that would double-free or use freed memory is rejected before it runs.',
					'The difference from a managed language is not speed alone but determinism: freeing memory at a known point instead of an unpredictable pause is exactly what a latency path needs.',
					'The trade is compile time and, sometimes, a differently shaped data structure for rules that cost nothing at run time. Ownership and borrows are erased by the time the code is machine code.',
					'You meet it when a hot path pre-allocates or pools instead of calling malloc, because allocation takes a lock and reducing allocations often beats any algorithmic change.',
				],
				requires: ['16'],
			},
			{
				id: '18',
				lab: '18-networking',
				slug: 'networking',
				title: 'Networking: from wires to sockets',
				summary:
					'Frames, packets, TCP and UDP, the socket API, and the latency path from NIC to application.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'Market data arrives on a socket, so the kernel path and its copies are a direct cost on every message.',
				why: [
					'The layers exist so each solves one problem and can be replaced without touching the others, and the price is the headers, which dominate the bytes for small messages.',
					'TCP builds an ordered, reliable stream out of an unreliable network, and the trade is a round trip to set up and a stall whenever a packet is lost. UDP makes no promises, which is right when a late message is worthless.',
					'The socket is the only part the program sees, and each send and recv is a boundary crossing, so a program that sends a small message per call pays tens of nanoseconds of crossing for every message.',
					'You meet it when a market data feed uses UDP and sequences its own recovery, because it wants the newest state, not a reliable replay of every message.',
				],
				requires: ['14', '15'],
			},
			{
				id: '19',
				lab: '19-kernel-bypass',
				slug: 'kernel-bypass',
				title: 'The kernel network stack and kernel bypass',
				summary:
					'Interrupts, NAPI, copy costs, then DPDK, AF_XDP, io_uring, and RDMA. Where the microseconds hide.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'This is where the last microseconds of a receive path come from, and the reason co-located boxes run poll-mode drivers.',
				why: [
					"The stack is general on purpose: it checks and routes every packet, works out which of many programs owns it, and copies it into that program's memory. The cost of all that generality is paid per packet.",
					"Bypass trades the kernel's checking and sharing for speed, so it is worth it only when the message never leaves the box and the per-packet cost is genuinely the limit.",
					'The trade is a dedicated spinning core and owning the protocol: a poll-mode driver burns a core whether or not packets arrive, and with DPDK there is no TCP stack unless you bring one.',
					'You meet it when a colocated trading box pairs proximity with bypass, because together they remove the geography and the kernel from the path.',
				],
				requires: ['18'],
			},
			{
				id: '20',
				lab: '20-compilers-and-runtimes',
				slug: 'compilers-and-runtimes',
				title: 'Compilers, linkers, and runtimes',
				summary:
					'Source to machine code, optimization passes, linking, loading, and what the compiler is allowed to assume.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'You cannot reason about latency without knowing what the optimizer kept, removed, or reordered, and what it is forbidden to touch.',
				why: [
					'You do not run the code you wrote, you run what the compiler produced from the assumptions it was allowed to make, all under one rule: the program must behave as if the source had been run directly.',
					'The as-if rule is powerful because it lets the compiler assume your program does nothing it is not allowed to do, so undefined behaviour, hidden aliasing, and data races all become licenses for the optimizer.',
					'The trade for a latency system falls out of one requirement, no pause the program does not control, which rules out a collector and a blocking JIT and points at ahead-of-time with a small runtime.',
					'You meet it when a benchmark you do not consume is deleted, because dead code elimination removes work whose result is never observed.',
				],
				requires: ['17'],
			},
			{
				id: '21',
				lab: '21-performance-engineering',
				slug: 'performance-engineering',
				title: 'Performance engineering',
				summary:
					'Profiling, perf, cache effects, false sharing, SIMD, and measuring instead of guessing.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'The whole discipline in one rule: measure first, and know your counters, because intuition about the machine is usually wrong.',
				why: [
					'Performance engineering is a science with a bad reputation because it is usually done as guesswork, and guesswork about a modern CPU is wrong more often than it is right. The discipline is to stop guessing.',
					'The trade is one change at a time: two changes and a moved number tell you nothing about which one did it, so the measurement has to hold everything else fixed.',
					'The wins that pay most are not tricks but plain facts about the machine: better memory layout, fewer instructions, and no unintended sharing between cores.',
					'You meet it in false sharing, where two threads writing different variables on one cache line ping-pong it forever, and the fix costs a few bytes.',
				],
				requires: ['12'],
			},
		],
	},
	{
		id: 'track-3',
		slug: 'low-latency',
		index: 3,
		title: 'Low-latency systems',
		level: 'low-latency',
		lede: 'The systems track pointed at a hard deadline. These topics are quant-native, but they are systems problems first: data structures, memory placement, and hardware.',
		modules: [
			{
				id: '22',
				lab: '22-measuring-time',
				slug: 'measuring-time',
				title: 'Measuring time',
				summary:
					'Monotonic clocks, the TSC, latency versus throughput, and percentiles that do not lie.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'You cannot improve a number you cannot measure, and an average latency hides the tail that actually hurts.',
				why: [
					'The ruler is the whole foundation: every claim about speed rests on a clock reading and a subtraction, and both mislead if you do not know what they do. A wall clock can be stepped, so a duration built on it can be wrong or negative.',
					'The trade is reading cost against correctness: the timestamp counter is the cheapest reading but it is per-core, and a thread that migrates is comparing two time bases, so pinning the work is what makes the readings comparable.',
					'The average is not the number the strategy sees, so the honest description is a histogram and its percentiles. A service that answers in a microsecond ninety-nine times and a millisecond once has a p99 a client notices and an average that hides it.',
					'You meet it in coordinated omission, where a benchmark that waits for each response stalls with the system and never records the requests it should have sent, so the reported tail is a fiction.',
				],
				requires: ['15'],
			},
			{
				id: '23',
				lab: '23-lock-free-ring-buffer',
				slug: 'lock-free-ring-buffer',
				title: 'Lock-free data structures and the ring buffer',
				summary:
					'The single-producer single-consumer ring, memory ordering, cache-line padding, and why locks are not always the enemy.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'The ring between stages of a trading path is the canonical lock-free structure, and getting its fencing wrong is silent data loss.',
				why: [
					'A lock is easy but contended exactly when it matters: the head and tail of a busy queue are hot spots, so the kernel arbitrates, a thread sleeps, and a context switch costs thousands of cycles.',
					'The ring sidesteps that by giving the writer and the reader their own counters, so no two threads write the same word and no lock is needed. The delicate part is ordering, not the arithmetic.',
					'The trade is a bounded ring: an unbounded queue turns a fast producer into an out-of-memory crash, while a bounded ring turns it into backpressure or a counted drop a system can survive.',
					'You meet it in the hand-off between a feed thread and a strategy thread, where a release store of the producer index and an acquire load of it are the whole contract, and a missing ordering is a lost message.',
				],
				requires: ['16'],
			},
			{
				id: '24',
				lab: '24-numa-and-memory-pools',
				slug: 'numa-and-memory-pools',
				title: 'NUMA, memory pools, and allocation-free paths',
				summary:
					'Non-uniform memory, first touch, huge pages, and removing the allocator from the hot path.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'Touching memory that belongs to the wrong socket costs as much as a cache miss you could have avoided by placing it well.',
				why: [
					'On a two-socket machine memory is not equally far away, so a thread should work out of the close half. Ignoring it means paying a remote-memory tax on every access that could have stayed local.',
					'The rule that decides where a page lives is first touch: it lands on the node of whichever thread writes it first, so a buffer initialized by one thread and used by another is on the wrong node half the time.',
					'The trade is a fixed pool against a general allocator: malloc takes locks and walks free lists, and any of those can turn a fast operation into a millisecond spike, so the hot path pre-allocates and allocates with a pointer bump.',
					'You meet it when a malloc in a hot loop shows up as a periodic millisecond spike in a histogram, and the pool makes the run flat.',
				],
				requires: ['13', '17'],
			},
			{
				id: '25',
				lab: '25-hardware-acceleration',
				slug: 'hardware-acceleration',
				title: 'Hardware acceleration: FPGAs, SmartNICs, GPUs',
				summary: 'When to move work off the CPU, and the shape of a hardware pipeline.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'The lowest-latency shops parse and filter market data in hardware, which moves the design question from software to pipeline.',
				why: [
					'The unifying idea is the hardware pipeline: a CPU fetches, decodes, and executes one instruction at a time with variation, while hardware lays the stages out as circuits and lets data flow through with no fetch and no decode.',
					'The trade is determinism for flexibility: an FPGA gives the same latency every message, which is worth more than a lower average when the constraint is the tail, but changing the algorithm means rebuilding the circuit.',
					'The crossing is often the cost, not the compute: a bus round trip is hundreds of nanoseconds to a microsecond, so a design that moves data per message is a bus-latency design no matter how fast the chip is.',
					'You meet it when a trading design keeps the parse and filter on the same card that receives the packets, so the data never crosses until a decision has already been made.',
				],
				requires: ['11', '14'],
			},
			{
				id: '26',
				lab: '26-trading-path',
				slug: 'trading-path',
				title: 'The trading path: feed handlers, gateways, sequencing',
				summary:
					'How a market data and order path is assembled, and where each stage spends its time.',
				languages: ['cpp', 'rust', 'python'],
				status: 'built',
				quantLens:
					'This is the systems track in production form: a pipeline with a budget per stage and a clock that does not stop.',
				why: [
					'The path is a pipeline of stages, each on a pinned core and each handing off through a ring, and the whole thing is timed so the sum is a number the team owns and defends.',
					'The exchange is at the far end and its latency is not yours to change, so the budget you own is everything up to the wire plus the return, which is why effort before the order leaves is worth more than effort after.',
					'The sequence number is the truth: a multicast feed can drop a packet and the gap is the only sign, so a feed handler that does not track it will silently serve a wrong book, which is worse than no book.',
					'You meet it when a team measures per stage with tails, because a single end-to-end number tells you the path is slow but not where, and per-stage histograms turn a mystery into a list of targets.',
				],
				requires: ['22', '23'],
			},
		],
	},
	{
		id: 'track-4',
		slug: 'quant',
		index: 4,
		title: 'Quant foundations',
		level: 'quant',
		lede: 'The lens at the end. These are the models and mechanisms the trading side is written in, kept last so the systems underneath are already in place.',
		modules: [
			{
				id: '27',
				lab: '27-probability',
				slug: 'probability-and-stochastic-processes',
				title: 'Probability and stochastic processes',
				summary: 'The tools the rest of quant is written in, motivated by prices.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Every signal is a claim about a distribution, and the hard part is that the distribution moves.',
				why: [
					'A price is not a fact but a draw from a distribution you never see, so probability is the language for talking about it. A signal is a claim that the process is not a martingale in some window, and the burden is on the signal to show it.',
					'The trade is a model against reality: the normal is clean and everywhere because of the central limit theorem, but real returns break its two conditions, so the middle matches and the tail does not, which is exactly where the money is.',
					'Uncertainty grows with the square root of time, not with time, which is why a one-day move is about the square root of 252 times smaller than a one-year move and why annualized volatility is the daily number times that root.',
					'You meet it when a position sized on a normal assumption understates the loss from a tail event, systematically, because the tails are where the normal is most wrong.',
				],
			},
			{
				id: '28',
				lab: '28-numerics',
				slug: 'numerical-methods',
				title: 'Numerical methods and floating point',
				summary: 'IEEE 754, error, stability, and why the naive formula is often the wrong one.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Two formulas that are equal on paper are not equal in binary, and the gap shows up as a wrong price at the worst time.',
				why: [
					'Binary cannot hold most decimals exactly, so floating point rounds every result, and the gap between two formulas equal on paper is where prices go wrong at the worst moment.',
					'The serious error is not a single rounding but cancellation: subtract two nearly equal numbers and the small error already present becomes most of the answer. The fix is almost never more precision, it is rewriting the formula.',
					'The trade is range for exactness: floating point spends its precision relative to the magnitude, so it covers a huge range in 64 bits, and it is not reproducible across machines the way fixed point is.',
					'You meet it when a naive running sum drops small contributions once the total is large, which is the default behavior of a running mean or variance computed naively.',
				],
				requires: ['09'],
			},
			{
				id: '29',
				lab: '29-order-book',
				slug: 'market-microstructure',
				title: 'Market microstructure and order books',
				summary:
					'The limit order book, the matching rules, and the mechanics behind a quoted price.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'The order book is the data structure the whole business reads, and its update rules are a systems problem as much as an economics one.',
				why: [
					'The book exists as two sorted lists of resting interest, and the gap between the best bid and ask is the cost of trading now instead of waiting. A taker pays it for immediacy; a maker waits and earns it.',
					'The trade is adverse selection: the orders that trade against a resting order are more likely to be the informed ones, so the spread is what the maker earns on uninformed flow to cover the losses on informed flow.',
					'Queue position is a real asset under price-time priority, which is why speed matters even for a maker and why a needless cancel and repost costs you your place.',
					'You meet it when the book empties in a crash: it is not a glitch, it is makers correctly deciding that the risk of being filled is not worth the spread.',
				],
				requires: ['26'],
			},
			{
				id: '30',
				lab: '30-matching-engine',
				slug: 'matching-engines',
				title: 'Matching engines and exchange protocols',
				summary:
					'How an exchange matches, the wire protocols, and what a co-located participant actually talks to.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Knowing the match algorithm and the protocol is knowing exactly what your order will do and how long the round trip is.',
				why: [
					'The engine applies one message at a time in a fixed order so every participant can rebuild the same result, and the hard constraint is determinism, not raw throughput.',
					'The trade is the match rule: FIFO rewards speed and queue position, pro-rata rewards size, and a strategy tuned on one venue can fail on another with a different allocation rule.',
					'The feed is an event log, not a summary: a participant starts from a snapshot and applies increments by sequence, and a gap is a correctness fault to re-snapshot, not something to patch over.',
					'You meet it in the ack window, where an order may or may not be live and a system that assumes it is not can double up on a retry.',
				],
				requires: ['29'],
			},
			{
				id: '31',
				lab: '31-backtest',
				slug: 'backtesting-and-execution',
				title: 'Backtesting, execution, and risk systems',
				summary: 'Turning a signal into orders without fooling yourself.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A backtest that ignores queue position, latency, and fees is a story, and the systems track is what keeps it honest.',
				why: [
					'A backtest is a rehearsal, and the danger is that the rehearsal is easier than the show: fills at prices that were not available, a universe that keeps only the survivors, and no fees.',
					'The trade is honesty against flattery: the only test that means anything is data the strategy has never seen, so a result that only holds in-sample describes a strategy that worked once, not one that works.',
					'Costs decide the strategy: a high-turnover strategy lives or dies on the spread and the fee, and a fill model that fills at the midpoint for free is optimistic by half a spread per trade.',
					'You meet it when the drawdown, not the return, decides survival, and when pre-trade risk checks, price band, size limit, position limit, and kill switch, are the last line before a single bad order ends a firm.',
				],
				requires: ['29', '30'],
			},
		],
	},
	{
		id: 'track-5',
		slug: 'physical',
		index: 5,
		title: 'The physical world',
		level: 'foundations',
		lede: 'The layers below the wire: how a bit becomes an electromagnetic wave and comes back, over copper, radio, and light. Everything above assumes the signal arrives. This track is how, and what the medium costs.',
		modules: [
			{
				id: '32',
				lab: '32-signals',
				slug: 'radio-and-signals',
				title: 'Radio and signals: bits in the air',
				summary:
					'Carrier waves, modulation, bandwidth, antennas, and how a bit becomes an electromagnetic wave and back.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Every wireless hop is a shared medium with a collision and retry cost, which is the latency a wired path does not pay.',
				why: [
					'A radio link exists because air carries only smooth waves, so a square wave of ones and zeros would spread into a mess. The sender picks one pure tone and wiggles it in a pattern that carries the bits.',
					'The trade is bits per symbol against margin: a denser constellation packs more bits into the same symbol time, and the points get closer, so it needs a cleaner channel. A link at a good ratio pushes a dense constellation and falls back to a sparse one when the channel worsens.',
					'Bandwidth is the lever, power is not, and Shannon makes it precise: capacity grows with the logarithm of the ratio, so each extra decibel at a good ratio buys almost nothing while doubling the band doubles the capacity.',
					'You meet it when a phone shows five bars one step and two the next, because the wave reflects off walls and people and the copies add or cancel.',
				],
			},
			{
				id: '33',
				lab: '33-ethernet',
				slug: 'ethernet-and-phy',
				title: 'Ethernet and the physical layer',
				summary:
					'Encoding on the wire, links and PHYs, and how a frame physically moves between two ports.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'The last metre is copper or fibre, and its error and retry behaviour sets the floor on a co-located link.',
				why: [
					'The wire cannot send a one as a single voltage, because the receiver has no way to know where one bit ends and the next begins, so the transmitter sends transitions and the receiver rebuilds its clock from them.',
					'The trade is bandwidth for timing: a line code guarantees frequent transitions so the clock can follow and keeps the average voltage near zero, at the cost of extra bandwidth.',
					'The CRC detects errors, it does not correct them, and it is not a security check: a corrupt frame is dropped silently and left for a higher layer to notice the loss.',
					'You meet it in the last metre, a few hundred nanoseconds of PHY plus about five nanoseconds per metre of cable, which is the floor between two co-located boxes.',
				],
				requires: ['18'],
			},
			{
				id: '34',
				lab: '34-wifi',
				slug: 'wifi',
				title: 'WiFi and 802.11',
				summary: 'Contention, the MAC, channels, and why wireless latency is bursty.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'WiFi is a shared, contended medium, so its tail latency is far worse than its average, which is fatal for anything real-time.',
				why: [
					'WiFi shares one patch of radio and has no wire to hear a collision on, so a station avoids collisions instead of recovering from them, because its own signal drowns out everything else.',
					'The trade is fairness and few collisions, paid for in delay: the backoff window doubles on a collision, so retries spread further apart under load and the delay grows with the number of neighbours.',
					'The average latency looks fine but the tail is ten times worse and arrives at random, which is exactly the wrong shape for anything with a deadline.',
					'You meet it when a fast band reaches the fewest rooms, so a client that moves away drops back to the crowded, slower band.',
				],
				requires: ['32', '33'],
			},
			{
				id: '35',
				lab: '35-ble',
				slug: 'bluetooth',
				title: 'Bluetooth and BLE',
				summary: 'Classic Bluetooth, BLE, connection intervals, and duty-cycled links.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'BLE is duty-cycled: its latency is the connection interval, and its battery life is the price of that interval.',
				why: [
					'Bluetooth is built for the opposite job from WiFi: a short, private, low-power link, so it schedules instead of contending and sleeps between connection events.',
					'The trade is latency against battery, and the connection interval is the number you tune: a shorter interval means a queued packet waits less and the peripheral wakes more, a longer one the reverse.',
					'Throughput is small by design, a few tens of bytes per packet, so bulk work is the wrong shape and batching changes into one write beats many small ones.',
					'You meet it when a sensor reports once a minute on a long interval and a high slave latency, sleeping almost all the time, and a mouse uses a short interval so a click is not late.',
				],
				requires: ['32', '34'],
			},
			{
				id: '36',
				lab: '36-cellular',
				slug: 'cellular',
				title: 'Cellular: 4G, 5G, and the radio access network',
				summary: 'Scheduling, OFDMA, handover, and the structure of a mobile network.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Mobility costs a handover interruption, and the air interface is scheduled rather than contended, so its tail is steadier than WiFi and its floor is the frame.',
				why: [
					"Cellular schedules the air instead of letting phones fight for it, so there is no collision and no backoff, which is why a phone's rate is steady and its delay predictable.",
					'The trade is that latency is set by the machinery, not the distance: propagation over a few kilometres is microseconds, so 5G rewrote the frame structure rather than the tower.',
					'Bandwidth does not fix latency: a wide channel raises the rate, and the round trip is still set by the frame structure and the core, which are separate budgets.',
					'You meet it when a handover interrupts the session for tens of milliseconds, which is the price of mobility, and a device that cannot tolerate it has to pin or handle the break.',
				],
				requires: ['32'],
			},
			{
				id: '37',
				lab: '37-gnss',
				slug: 'positioning-and-satellite',
				title: 'GPS, satellite, and positioning',
				summary: 'GNSS signals, pseudoranges, trilateration, and satellite timing.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Positioning is a clock problem: the path delay and the clock offset are the same measurement, and the fix corrects for both.',
				why: [
					'Positioning turns the medium into a measurement: a satellite broadcasts what amounts to a timestamp and the receiver notes when it arrived, so the difference is a distance.',
					"The trade is that the receiver's clock bias is one unknown added to every distance, so a single distance is useless and four satellites solve for the three coordinates and the bias at once.",
					'The arithmetic of precision is brutal: a nanosecond of timing error is about thirty centimetres, so GPS is really a very careful clock, not a map.',
					'You meet it when a fix wobbles in a city, because buildings reflect the signal and the receiver hears a copy that took a longer path.',
				],
				requires: ['32'],
			},
		],
	},
	{
		id: 'track-6',
		slug: 'software',
		index: 6,
		title: 'Software engineering',
		level: 'systems',
		lede: 'The other half of building software: the ideas and tools that are not about the machine but about the code. Algorithms, design, testing, data, distribution, security, and how to run a service. This track turns "understand computers" into "build anything".',
		modules: [
			{
				id: '38',
				lab: '38-algorithms',
				slug: 'linear-structures-and-hashing',
				title: 'Linear structures and hashing',
				summary:
					'Arrays, linked lists, hash tables, and the memory layout that decides which operations are cheap.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'The wrong structure turns a linear walk into a quadratic crawl, and on a hot path that is the whole budget.',
				why: [
					'The structure is the arrangement and the algorithm is the steps that use it, and the two are chosen together, because the layout decides which operations are fast.',
					'The trade is pay now or pay per call: sort once and a later lookup is a handful of steps, keep it unsorted and every lookup is a walk, which is the shape of every structure decision.',
					'The honest lesson is that layout beats cleverness: a linked list often loses to an array even for the insert it is supposed to win, because the cache respects contiguous memory and not the picture in your head.',
					'You meet it when a scan inside a loop over the same list turns linear work into quadratic, and a hash table or a tree turns the inner scan into a lookup.',
				],
				requires: ['12'],
			},
			{
				id: '39',
				slug: 'trees-and-heaps',
				title: 'Trees and heaps',
				summary: 'Binary search trees, balanced trees, and the heap behind a priority queue.',
				languages: [],
				status: 'built',
				quantLens:
					'A balanced tree keeps order logarithmic, which is the promise that turns a million keys into about twenty comparisons.',
				requires: ['38'],
			},
			{
				id: '40',
				slug: 'graphs',
				title: 'Graphs',
				summary:
					'Representations, depth-first and breadth-first search, and shortest paths under edge weights.',
				languages: [],
				status: 'built',
				quantLens:
					'Routing, dependency resolution, and reachability are all graph questions, and the traversal you pick has to match the question.',
				requires: ['38', '39'],
			},
			{
				id: '41',
				slug: 'sorting',
				title: 'Sorting',
				summary:
					'The comparison bound, merge sort and quicksort, heapsort, and the hybrids a real library ships.',
				languages: [],
				status: 'built',
				quantLens:
					'Sorting a batch once turns every later lookup into a handful of steps, which is the trade that keeps a hot path off a scan.',
				requires: ['38', '39'],
			},
			{
				id: '42',
				slug: 'searching',
				title: 'Searching',
				summary: 'Binary search and the variants that find a key, a bound, or an answer.',
				languages: [],
				status: 'built',
				quantLens:
					'A binary search over a sorted array is one of the cheapest lookups there is, and the cost is paid once at sort time.',
				requires: ['38', '41'],
			},
			{
				id: '43',
				lab: '43-complexity',
				slug: 'complexity',
				title: 'Complexity and the cost of code',
				summary:
					'Big O, the cost model behind it, amortised analysis, and why the constant matters when n is small.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Complexity is the first-order question; after that the constant and the cache behaviour decide.',
				why: [
					'Complexity exists to compare algorithms by how their cost grows, because at a million items the difference between a walk and every-item-against-every-other decides whether the job finishes in a second or a week.',
					'The trade is a first cut against a verdict: Big O drops the constants and keeps the shape, but the constant factor, the memory hierarchy, and the actual size of n decide real performance.',
					'Amortized is a stronger promise than average case: it bounds the total cost over any long sequence of operations, whatever the input order, which is why a dynamic array is safe as a stack or a queue.',
					'You meet it when the algorithm with the worse class still wins below the crossover size, which is why real sort routines switch to insertion sort for small runs.',
				],
				requires: ['38', '39', '40', '41', '42'],
			},
			{
				id: '44',
				lab: '44-software-design',
				slug: 'software-design',
				title: 'Software design: abstraction, modules, interfaces',
				summary:
					'Decomposition, interfaces, coupling and cohesion, and the patterns that keep a system changeable.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A system you cannot change is a system you cannot make fast, so design is a performance concern too.',
				why: [
					'Design is the shape of the whole program, and it decides whether the next change is a one-line edit or a week of untangling, which on a trading system is the difference between a system you can make fast and one you cannot.',
					'The trade is indirection against coupling: every interface, wrapper, and layer costs a hop and a thing to read, so add one when it hides a decision or breaks a dependency, not to look organized.',
					'The goal is a directed acyclic graph of dependencies, because a cycle means two things are really one, and breaking it is usually the single highest-value refactor in a tangled codebase.',
					'You meet it when illegal states become unrepresentable: writing the states and transitions of a state machine down makes a whole class of bugs disappear instead of being tested for.',
				],
				requires: ['38', '43'],
			},
			{
				id: '45',
				lab: '45-testing',
				slug: 'testing-and-correctness',
				title: 'Testing and correctness',
				summary:
					'Unit, property, and integration tests, fuzzing, and how to be confident the code is right.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A latency bug is found by a test that runs the path, not by staring at it, so correctness work is the base of the fast path.',
				why: [
					'Nobody can prove a real program correct, so a good engineer gathers evidence cheaply and continuously instead, and arranges the code so the evidence is easy to get.',
					'The trade is speed against realism: unit tests are fast and precise, integration tests catch wiring mistakes, and end-to-end tests are convincing but fragile, so the count follows the cost and the failure signal.',
					'A regression test is the highest-value kind, because it is aimed at a real failure rather than an imagined one and it fails before the fix and passes after, so the bug can never come back silently.',
					'You meet it when untested code is where the outage lives: the error path, the reconnect, the cancel, and the partial fill run rarely and matter most, so test the paths that only fire when something else has gone wrong.',
				],
				requires: ['44'],
			},
			{
				id: '46',
				lab: '46-version-control',
				slug: 'version-control-and-builds',
				title: 'Version control, builds, and dependencies',
				summary:
					'Git, branching, reproducible builds, package management, and the CI that ties them together.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens: 'A build you cannot reproduce is a benchmark you cannot trust.',
				why: [
					'Software is made in teams over years, so a change that cannot be traced, a build that differs from the last one, or a dependency that silently drifts is a bug you will spend a day on.',
					'The trade is control for convenience: a lockfile records the exact versions actually installed so every machine builds the identical tree, and vendoring or a monorepo trades some convenience for that control.',
					'Reproducibility is a debugging tool: when the build is a pure function of the source, a hash names an exact binary, and you can prove the shipped artifact came from the reviewed commit.',
					'You meet it when two developers build different software from the same source because the lockfile was not committed, which is one of the most confusing bugs in the field.',
				],
				requires: ['45'],
			},
			{
				id: '47',
				lab: '47-databases',
				slug: 'databases',
				title: 'Databases and data modeling',
				summary:
					'The relational model, indexes, transactions, normalization, and where to reach for a store that is not relational.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'The data model decides the query plan, and the query plan decides the latency, long before any tuning.',
				why: [
					'A database exists because a file will hold bytes but will not answer a question like which orders shipped late last week, and the moment data has structure you want to ask things of it.',
					'The trade is lookup against write cost: an index maps values to rows so the engine jumps instead of scans, and every write maintains it, which is why a table with many indexes writes more slowly.',
					'The plan is the latency, not the SQL text: the same query can run as a fast path or a slow one, and the planner picks from estimated costs, which is why EXPLAIN ANALYZE is where you look.',
					'You meet it when a query that is fast with a selective filter gets slow when the filter is loosened, because the planner ignores the index once it matches a large fraction of the table.',
				],
				requires: ['38'],
			},
			{
				id: '48',
				lab: '48-distributed-systems',
				slug: 'distributed-systems',
				title: 'Distributed systems',
				summary:
					'Consistency, replication, partitioning, consensus, idempotency, and the failure modes a network introduces.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A distributed system trades latency for a guarantee, and the guarantee is the thing you are actually buying.',
				why: [
					'A distributed system is several computers that must look like one over a network that can lose, delay, and reorder anything and whose clocks do not agree, and almost every hard problem comes from that gap.',
					'The trade is that a timeout is not a failure: a remote call may have succeeded and you never heard, so the design is to make operations idempotent and safe to retry, which is how at-least-once becomes effectively exactly once.',
					'Consensus costs a round trip to a majority, and reads that want to be linearizable need the leader or a quorum read, which is the latency you pay for the guarantee and a single-node database does not.',
					'You meet it when a user saves and then sees the old value, because the reload hit a lagging replica, and the fix is a guarantee narrower than the whole system, such as read-your-writes.',
				],
				requires: ['18', '47'],
			},
			{
				id: '49',
				lab: '49-security-and-cryptography',
				slug: 'security-and-cryptography',
				title: 'Security and cryptography',
				summary:
					'Threat models, hashing, symmetric and public-key encryption, TLS, authentication, and the common implementation bugs.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					"A bit of key or digest buys security on a logarithmic scale, so every extra bit doubles the attacker's work.",
				why: [
					'The network is where an adversary lives, so security is the set of techniques that make a conversation safe over a channel you do not control, where anyone on the path can read, change, replay, or drop what you send.',
					'The trade is that the primitives are rarely the weak point: a nonce reused in a stream cipher can expose plaintext, and encrypting without authenticating lets an attacker flip bits, so how they are used is the risk.',
					'The bugs that actually get exploited are injection, cross-site scripting, secrets in the wrong places, and trusting the client, not a broken cipher.',
					'You meet it when a certificate proves the name and not the honesty: phishing works because the attacker gets a valid certificate for a lookalike name.',
				],
				requires: ['48'],
			},
			{
				id: '50',
				lab: '50-web-and-apis',
				slug: 'web-and-apis',
				title: 'Web, APIs, and protocols',
				summary:
					'HTTP, REST and its alternatives, sessions and tokens, caching, versioning, and the request path through the edge.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'The wire changed three times and the semantics did not, so the method, path, and status code are the parts worth getting right.',
				why: [
					'Almost every service speaks one protocol, so most web design questions are about using it well: which verb, which status code, what to cache, how to carry identity, and how to change the API without breaking every client.',
					'The trade is the method promises: safe methods do not change state and idempotent methods give the same result whether sent once or several times, which is why a retried POST can create two orders and why payment systems ask for an idempotency key.',
					'Follow the conventions and everything in the network understands your service, and an error returned as 200 hides failures from every cache, proxy, and monitor in the path.',
					'You meet it when a change did not deploy but the request is being served from a cache in front of it, and the fix is a Cache-Control that says what the cache may do.',
				],
				requires: ['49'],
			},
			{
				id: '51',
				lab: '51-operating-a-service',
				slug: 'operating-a-service',
				title: 'Operating a service',
				summary:
					'Deploy, observability, SLOs, incidents, and the on-call reality of running software for other people.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'The p99 you promise is the p99 someone will notice, and observability is how you find out before they do.',
				why: [
					'A program is a file and a service is a program running for other people right now, so the second half of the job is delivering it without an outage and seeing what it is doing when it misbehaves.',
					'The trade is an error budget: a target of 99.9 percent leaves a budget for failure, so a risky deploy is a decision to spend some, and a team that aims for 100 percent has no room to ship.',
					'An alert should fire on a symptom a user would notice, not on a cause you guessed, because high CPU on a service that is keeping up is not an incident and a service can be broken at low CPU.',
					'You meet it when you mitigate before you diagnose, because the first job is to reduce the impact, and a blameless postmortem is the only way to get accurate detail and make the next time cheaper.',
				],
				requires: ['50'],
			},
		],
	},
	{
		id: 'track-7',
		slug: 'cloud',
		index: 7,
		title: 'Cloud foundations',
		level: 'systems',
		lede: 'The primitives of cloud computing, provider-agnostic. Not "this is how AWS works", but the concepts that are true across AWS, GCP, Cloudflare and Azure, each with its equivalents. Object storage is object storage wherever you rent it.',
		modules: [
			{
				id: '52',
				lab: '52-cloud-model',
				slug: 'cloud-model',
				title: 'The cloud model',
				summary:
					'Regions, availability zones, tenancy, the control plane and the data plane, and the shared responsibility model.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A region is a latency choice and a failure domain, and where you place a service sets both its floor and its blast radius.',
				why: [
					'The cloud is made of the same boxes you already learned, arranged and shared differently, so the questions change: where you place a resource decides how far a request travels and how much of the world goes dark when one building fails.',
					'The trade is the zone as the unit of failure and the region as the unit of latency: copies in three zones survive a zone loss, and the distance between zones sets a floor on cross-zone latency that no tuning removes.',
					'Every service has a control plane that manages it and a data plane that serves traffic, and knowing which one is degraded decides whether you have an incident or an inconvenience.',
					'You meet it when a provider says the API is degraded but your traffic keeps flowing, because the control plane is down and the data plane is not.',
				],
				requires: ['48'],
			},
			{
				id: '53',
				lab: '53-cloud-compute',
				slug: 'cloud-compute',
				title: 'Compute: VMs, containers, serverless',
				summary: 'The three shapes of compute, when each fits, and what each hides from you.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Serverless trades a cold start for no idle cost; a VM trades a boot for control, and the choice is a latency decision.',
				why: [
					'The three shapes are three points on one line from the most control to the least, and the trade is the same at every point: the more the provider hides, the less you own and the less you pay when nothing runs.',
					'The trade is a cold start: scaling to zero is cheap and it has a cost, because the first request after a quiet spell pays for a copy to be created while the rest do not.',
					'Isolation differs too, and it is a security property: a hypervisor gives the strongest wall, a container shares the kernel, and a function uses the platform sandbox, so a stronger wall costs more to build and to cross.',
					'You meet it when an app is fast on the first tap of the day and instant after that, because the first tap paid a cold start the later ones did not.',
				],
				requires: ['52'],
			},
			{
				id: '54',
				lab: '54-cloud-storage',
				slug: 'cloud-storage',
				title: 'Storage: object, block, file',
				summary:
					'The three storage primitives, durability versus availability, and the tiers between them.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Object storage is cheap and slow, block storage is fast and attached, and the wrong one is a latency bug you cannot fix in code.',
				why: [
					'Storing bytes and serving bytes are two different promises, and holding them apart clears up the design: a store can promise eleven nines of durability and still be unreachable for about fifty minutes a year.',
					'The trade is the primitive against the access pattern: object storage is cheap and slow with no seeking, block storage is fast and tied to one machine, and file storage sits between, so a database on object storage is a slower database.',
					'The tiers trade a lower price for slower or rarer access, with a minimum duration that bites when you delete early and are billed as if it stayed.',
					'You meet it when a service says it is experiencing issues while insisting your data is safe, which is the durability and availability split in one sentence.',
				],
				requires: ['52'],
			},
			{
				id: '55',
				lab: '55-cloud-networking',
				slug: 'cloud-networking',
				title: 'Cloud networking',
				summary:
					'VPCs, subnets, load balancers, DNS, the CDN, and private connectivity between them.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Every hop a packet takes inside the cloud is a few hundred microseconds, and the topology decides how many hops there are.',
				why: [
					'Networking is the space between storage and compute, and almost every latency number a user feels is set here and almost every security boundary is drawn here.',
					'The trade is the public and private split: a private subnet has no route to the internet, so a database can reach out through a gateway while nothing inbound can reach it, which is the first security decision in any cloud design.',
					'Latency is the sum of the hops, and the hops are not equal: a round trip inside a zone is a fraction of a millisecond, across an ocean it is a hundred or more, so count the hops rather than blame the code.',
					'You meet it when a static image loads instantly and the same page with a database query behind it feels slow, because the image came from an edge cache and the query crossed a region.',
				],
				requires: ['52'],
			},
			{
				id: '56',
				lab: '56-managed-data',
				slug: 'managed-data',
				title: 'Managed data stores',
				summary:
					'Relational, key-value, document, wide-column, warehouse, cache, and search, and when each is the right shape.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'The store you pick fixes the query plan, the consistency, and the latency, so it is the first decision, not the last.',
				why: [
					'The store fixes the query you can afford, so the family is the first decision and not the last: rows you filter and join want a relational database, one value by key wants a key-value store, and a huge history you scan wants a warehouse.',
					'The trade is the access pattern: every store is fast at one shape of question and slow at the others, so a search box that greps a relational table is slow because a relational table is not a search index.',
					'You must know which store is the source of truth, because a cache and a read replica are copies, and a read from a lagging replica is fine for a dashboard and wrong for the balance you just changed.',
					'You meet it when a feature is slow in a way no amount of tuning fixes, because the store was chosen for the wrong access pattern.',
				],
				requires: ['47', '52'],
			},
			{
				id: '57',
				lab: '57-messaging-and-streaming',
				slug: 'messaging-and-streaming',
				title: 'Messaging and streaming',
				summary:
					'Queues, publish-subscribe, event buses, and streams, and the delivery guarantees of each.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A queue decouples a fast producer from a slow consumer, and the guarantee it gives decides your failure modes.',
				why: [
					'A service that calls another over the network waits, so if the callee is slow the caller is slow and if the callee is down the caller fails, and messaging is how one part hands work to another without being hostage to its speed or its uptime.',
					'The trade is that the work is asynchronous: the producer gets an acknowledgement that the message was accepted, not that it was done, so at-least-once is the honest default and a lost acknowledgement means a duplicate.',
					'The fix is an idempotent consumer with a key that turns a repeat into a no-op, which is how at-least-once delivery becomes an effect that happens once.',
					'You meet it when the order confirmation email lands a second after the checkout page thanks you, because the page published an event and returned and a separate worker sent the mail.',
				],
				requires: ['52'],
			},
			{
				id: '58',
				lab: '58-identity-and-secrets',
				slug: 'identity-and-secrets',
				title: 'Identity and secrets',
				summary: 'IAM, roles, service accounts, and where the keys actually live.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'The identity model is the security boundary, and a too-wide role is the quietest outage waiting to happen.',
				why: [
					'Every request comes from an identity, and two questions follow that are worth keeping apart: authentication proves who is making the request and authorization decides what they may do, and confusing the two is the classic mistake.',
					'The trade is that permissions creep: a developer debugging one thing gets a broad permission just for now, and two years later a compromised build pipeline can delete the production database with a role nobody remembers granting.',
					'The three rules are default deny, explicit deny wins, and a wildcard is a promise you probably do not want to make, because the list is the point.',
					'You meet it when a build deploys your site with nothing stored as a secret, because the CI job presents a signed token and the cloud issues a credential that expires when the job ends.',
				],
				requires: ['49', '52'],
			},
			{
				id: '59',
				lab: '59-observability-and-ops',
				slug: 'observability-and-ops',
				title: 'Observability and operations',
				summary:
					'Logging, metrics, tracing, configuration, and running a service without guessing.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'The three signals answer three questions, and the one you skipped is the one the incident needs.',
				why: [
					'A service you cannot see inside is a service you run on hope, and observability is the property that lets you ask new questions of a running system from what it already emits, without shipping new code.',
					'The trade is three signals with three shapes: metrics are cheap dials for is it healthy, logs are the expensive diary for what happened, and traces follow one request to show where the time went, and the incident always needs the one you did not collect.',
					'The trap is cardinality: every distinct combination of label values is a separate time series, so a user id in a label explodes the count, the bill follows, and the backend falls over.',
					'You meet it when the status page says all systems operational while a support queue fills up, because the check asked does the endpoint answer and the endpoint answered.',
				],
				requires: ['51', '52'],
			},
			{
				id: '60',
				lab: '60-reliability-and-dr',
				slug: 'reliability-and-dr',
				title: 'Reliability and disaster recovery',
				summary:
					'Multi-zone, backups, failover, recovery objectives, and the drills that prove them.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A backup you have not restored is a hope, and an RTO you have not tested is a number in a document.',
				why: [
					'Everything fails, so reliability engineering asks two questions: how much can you lose before it matters, and how long can you be down, and those two numbers set the cost of the system.',
					'The trade is availability as a product and a chain: components in series multiply, so a request through five things each 99.9 percent available is 99.5 percent, and adding a dependency can lower availability more than adding a replica raises it.',
					'The only backup that counts is the one you have restored, and a failover that has not been rehearsed is like a backup that has not been restored, which is why the real numbers come from drills.',
					'You meet it when a team says it backs up every night and discovers the restore is a full-cluster operation that takes six hours and has never been run.',
				],
				requires: ['52'],
			},
			{
				id: '61',
				lab: '61-cloud-cost',
				slug: 'cloud-cost',
				title: 'Cost as a design constraint',
				summary: 'The pricing models, where the money goes, and how cost shapes architecture.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Egress and idle capacity are where the bill hides, so cost is a design axis, not an afterthought.',
				why: [
					'In the cloud the cost is a flow metered by the second and the byte, set by the architecture long before anyone opens a bill, which makes it a design constraint like latency, not an afterthought.',
					'The trade is two invisible costs: egress is charged by the gigabyte while ingress is free, so a service that serves a lot of data can pay more to send it than to store it, and idle is compute you reserved and did not use.',
					'The levers follow from the shapes: right-size, turn off what is idle, tier storage, cache near the user, and commit the baseline.',
					"You meet it when an image service's first bill is far larger than the estimate, because the transfer cost was set the moment the architecture put the origin in one region and the viewers everywhere else.",
				],
				requires: ['52'],
			},
		],
	},
	{
		id: 'track-8',
		slug: 'mental-model',
		index: 8,
		title: 'Foundations of the field',
		level: 'foundations',
		lede: 'The connective layer the whole site rests on: the few numbers, the few trade-offs, the abstraction stack, and the reasoning method that generate everything else. Learn these and the field stops hiding things, because you can derive the rest.',
		modules: [
			{
				id: '62',
				slug: 'the-numbers',
				title: 'The numbers that define everything',
				summary:
					'Latency and throughput from a register to a network round trip, and the speed of light, each with an interactive.',
				languages: ['rust', 'python'],
				lab: '62-the-numbers',
				status: 'built',
				quantLens:
					'Almost every "it is slow" and "it is fast" reduces to a handful of numbers and how many of them a path spends.',
				why: [
					'Almost every it is slow and it is fast reduces to a handful of latencies and how many of them a path spends, so learning roughly how long each rung takes lets you estimate almost any system on the back of an envelope.',
					'The trade is that time is distance: a round trip across an ocean cannot be coded away because it is the speed of light, so a length of wire is a budget and past a point the only lever left is physics.',
					'Latency and throughput are not the same number, and confusing them causes real designs to fail: a bus full of people has high throughput and terrible latency, and a batching system trades one for the other on purpose.',
					'You meet it when a feature is fast on your laptop and slow in production, because the laptop had the data in cache and production had to cross a network.',
				],
			},
			{
				id: '63',
				slug: 'the-tradeoffs',
				title: 'The trade-offs',
				summary:
					'Consistency versus availability, latency versus throughput, cost versus durability, area versus depth. You always pay for one with another.',
				languages: ['rust', 'python'],
				lab: '63-tradeoffs',
				status: 'built',
				quantLens:
					'A design is a set of choices about which cost to pay, and the interview is watching you name them.',
				why: [
					'Every design is a set of choices about which cost to pay, and almost all of them are the same handful of trade-offs wearing different clothes, so a system design becomes a set of decisions you can name.',
					'The trade is the CAP choice under a partition, and the second mistake is treating it as permanent: a system can choose per operation and shift as the network changes, which is what PACELC fills in for the normal case.',
					"Latency against throughput is arithmetic, not a design flaw: batching raises throughput and makes every request wait, and by Little's law the latency blows up as you push toward the ceiling.",
					'You meet it when you update your profile picture, the page reloads, and the old picture is still there, because the system chose availability and low latency over strict consistency.',
				],
				requires: ['48', '62'],
			},
			{
				id: '64',
				slug: 'the-abstraction-stack',
				title: 'The abstraction stack',
				summary:
					'From electricity to a distributed system, what each layer hides and what it costs, in one figure linked to the modules.',
				languages: ['rust', 'python'],
				lab: '64-abstraction-stack',
				status: 'built',
				quantLens:
					'Every abstraction is a promise about what you may ignore and a bill for when the promise breaks.',
				why: [
					'Everything in the spine is a layer built on the one below, and the layers are why the field feels large, but once you see the shape they stop being separate facts and become one idea repeated.',
					'The trade is that every boundary is a place where work is done for you and each kind of crossing has a characteristic cost, from a function call to a cross-region request, five orders of magnitude apart.',
					'No abstraction is perfect: a leaky abstraction was supposed to let you ignore something and then forces it on you anyway, which is where the hard bugs live.',
					'You meet it when a page that felt instant on your machine takes ten seconds in production, because the database call inside the loop looked like a local function and was a network round trip each time.',
				],
				requires: ['62', '63'],
			},
			{
				id: '65',
				slug: 'the-reasoning-method',
				title: 'The reasoning method',
				summary:
					'A repeatable way to answer any design question, worked once in full: requirements, estimates, API, data model, scaling, failure, trade-offs.',
				languages: ['rust', 'python'],
				lab: '65-reasoning-method',
				status: 'built',
				quantLens:
					'The method is the difference between recalling an answer and deriving one, which is what makes you unshakeable.',
				why: [
					'The method is a short, fixed set of steps you run on any design question so the answer is derived rather than recalled, and the order matters because each step narrows the next.',
					'The trade is that the estimate does the heavy lifting: it is not for precision but to find out whether the system is one machine or a thousand, and the answer is almost always a power of ten.',
					'Asking questions is a step of its own, because a candidate who assumes a requirement instead of asking for it builds the wrong system well.',
					'You meet it the first time you are asked to estimate something before you build it, how many writes a day, how much it will cost, how long a query will take.',
				],
				requires: ['62', '63', '64'],
			},
			{
				id: '66',
				slug: 'the-master-pipeline',
				title: 'The master pipeline',
				summary:
					'The whole field as one linear view, from a bit to a distributed request, so nothing is unmapped.',
				languages: ['rust', 'python'],
				lab: '66-master-pipeline',
				status: 'built',
				quantLens:
					'The map is the model: when you can place any new thing on it, you are never lost.',
				why: [
					'The whole field can be drawn as one long line from a single bit to a request answered by a system spread across the world, and every topic on the site sits somewhere on it.',
					'The trade is that latency is a sum of the stages a request crosses, so the total is what the user feels, and the cheapest win is to not cross a stage at all.',
					'Every stage is a layer that hides the ones below it and charges rent, every stage is a trade, and debugging is finding the stage the time went to.',
					'You meet it when you read a trace of a slow request and see that 190 of the 200 milliseconds were one cross-region call and the compute was nothing.',
				],
				requires: ['64', '65'],
			},
		],
	},
	{
		id: 'track-9',
		slug: 'runtime',
		index: 9,
		title: 'Runtimes and accelerators',
		level: 'systems',
		lede: 'The machinery between a model and the silicon. A program becomes a graph, a compiler rewrites that graph for a target, one interface carries the result to whatever accelerator is plugged in, and buffers move the data across the boundary. Written for the reader who can call a framework but cannot yet say what sits between the code and the hardware, and for the interview where that gap is the whole question.',
		modules: [
			{
				id: '67',
				slug: 'the-runtime-work',
				title: 'The runtime work: the whole story in one pass',
				summary:
					'The problem the work was about, where the compiler ends and the runtime begins, how the track fits together, and one honest line on the role behind it.',
				languages: [],
				status: 'built',
				quantLens:
					'The same seam a trading stack lives on: where a change lands decides whether it is a schedule or a rewrite.',
				why: [
					'The track is written as one story before the detail because the stack only makes sense end to end: a compiler, an interface, buffers, a runtime, and the floor under it. Read as separate topics, the seam between them is invisible.',
					'It is taught from public sources only, so every claim can be checked. The cost is that employer specifics are left out, and the gain is that the material outlives any one job.',
					'The last page is a drill rather than a summary, because the work is judged by whether you can defend it out loud, not by whether you can recite it.',
					"The honest role line is part of the design: the pieces were built by a team, and the page says which part was the author's, because the follow-up question always asks.",
				],
			},
			{
				id: '68',
				slug: 'compiler-and-runtime',
				title: 'The compiler and the runtime: where the boundary sits',
				summary:
					'A program, a graph, a compiler that rewrites it, and a runtime that schedules it. What each side is, and where the line between them falls.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Every fast path is the compiler folding work away before it runs and the runtime deciding what to overlap, so knowing which side a change lives on decides whether the fix is in the code or in the schedule.',
				why: [
					'The split exists because the two jobs change for different reasons: a compiler changes when a language or a chip changes, a runtime when a schedule or a device changes. One boundary keeps each side from breaking the other.',
					'The line is a division of labor, not two files. A just-in-time compiler moves it into the run, an ahead-of-time path moves it back to build time, and naming which side owns a cost is the first move in a profile.',
					'Without the split, every why-is-this-slow question has no home. With it, the answer is either remove the work, which the compiler owns, or schedule it better, which the runtime owns.',
					'You meet it in this site when a framework says it compiles a function: the boundary just moved toward run time.',
				],
				requires: ['67'],
			},
			{
				id: '69',
				slug: 'xla-and-hlo',
				title: 'XLA and HLO: a program as a graph',
				summary:
					'How XLA reads a model graph, lowers it to HLO, and rewrites it. Fusion, buffer reuse, and why compiling for concrete shapes pays.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Fusion and memory reuse are the compiler doing the same thing a tight loop does: more work per pass over the data, so the trip to memory is paid once.',
				why: [
					'XLA works on the whole graph because the wins come from seeing every operation at once. Fusion, constant folding, and memory reuse are impossible one call at a time.',
					"HLO is the compiler's own form so one set of passes serves every framework. StableHLO is the frozen handoff so the framework and the compiler can each change without breaking the other.",
					'The trade is a compile cost up front for less work every run, and shape specialization is where it bites: a new batch size means a recompile because the old plan no longer fits.',
					'You meet it whenever a model recompiles on the first new batch size, the stall that shape specialization explains.',
				],
				requires: ['68'],
			},
			{
				id: '70',
				slug: 'pjrt-the-plugin-interface',
				title: 'PJRT, the plugin interface',
				summary:
					'The uniform device API: a framework calls one interface, each accelerator ships a plugin behind it, and PjRtClient owns the conversation with a device.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'One interface with many backends is the whole systems move: a stable call surface is how a gateway stays the same while the venue underneath it changes.',
				why: [
					'PJRT is a hub because direct connections grow as frameworks times devices and each one rots alone. One interface cuts that to frameworks plus devices.',
					'The interface is defined so a new chip is a plugin, not a change to every framework. The CPU is a plugin too, because a uniform path beats a special case.',
					'The trade is a fixed contract every backend must honor, including the awkward operations. It is paid once by the plugin author and repaid by every framework that never learns the chip exists.',
					'You meet it when a framework runs on a new accelerator without a rewrite: the chip shipped a plugin and nothing above it changed.',
				],
				requires: ['69'],
			},
			{
				id: '71',
				slug: 'buffers-and-the-c-api',
				title: 'Buffers and the C API',
				summary:
					'PjRtBuffer as a handle to device memory, the C ABI that lets a framework and a plugin in different languages meet, and the buffer rules: transfer, donation, and external references.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A buffer is a latency budget: a copy is a stall, so the design that lets data cross a boundary without copying is the same one that keeps a hot path off the allocator.',
				why: [
					'The boundary is C because two binaries built by different tools cannot be trusted to share a C++ layout. A flat, versioned struct of function pointers is the smallest contract that stays stable across years.',
					'The whole design exists to avoid a copy, because a transfer is a stall. Donation and external references are the two ways to cross without one, each with a lifetime rule attached.',
					'The size field and extension pointer are what make an addition safe across binaries built years apart: an old caller reads only the part it was built against.',
					'You meet it in the public changelog, a long run of additive entries and the rare breaking one that moves the version.',
				],
				requires: ['70'],
			},
			{
				id: '72',
				slug: 'execution-and-shapes',
				title: 'Execution and shapes',
				summary:
					'Running a compiled executable: asynchronous dispatch, the barrier, and why a new shape means a recompile.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'An async call that returns early and a plan built for the shapes it saw are the same idea as a hot path that never blocks and never allocates on the way in.',
				why: [
					'Execution is asynchronous because the device is a separate processor. Returning early lets the host queue the next step while the device computes, and the host waits only at the barrier where it needs a result.',
					'The plan is only valid for the shapes it was built for, so a new shape means a fresh compile and a first-call stall. That stall is the cost of specialization.',
					'Ahead-of-time trades a stall you control for one you do not: it compiles the expected shapes before the run, and a shape outside the set still compiles on demand.',
					'You meet it when the first request at a new batch size is slow: the runtime is compiling a plan it has never seen.',
				],
				requires: ['71'],
			},
			{
				id: '73',
				slug: 'sharding-and-collectives',
				title: 'Sharding and collectives',
				summary:
					'Splitting a program and its data across devices, and the all-reduce family that joins the partial results back into one.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A collective is a rendezvous, so the group runs at the pace of its slowest member, the same way a gateway waits on the one slow service behind it.',
				why: [
					'Sharding exists because one device has finite memory and finite speed, so a large model has to be spread. The split lifts both ceilings.',
					'Collectives are the price of the split: the slices depend on each other, so partial results have to be joined. Sharding makes the work parallel and collectives make it correct again.',
					'The cost lands on the interconnect, because a collective is a meeting every device must reach and the slowest link sets the pace. That is why a sharding that avoids a cross-device dependency is worth more than a convenient one.',
					'You meet it when a model is trained across many chips: the all-reduce is the join that keeps the copies in step.',
				],
				requires: ['72'],
			},
			{
				id: '74',
				slug: 'backends-tpu-and-gpu',
				title: 'Two backends: TPU and GPU',
				summary:
					'Two accelerator models, why they differ, and the one plugin contract both satisfy behind PJRT.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Special-purpose silicon against general hardware is the depth-against-flexibility trade, the same choice as an FPGA against a CPU in a feed handler.',
				why: [
					'The two designs encode different bets. The TPU spends its silicon on dense matrix math and wins when the workload stays that shape; the GPU spreads across many general processors and leans on software.',
					'Neither bet is free: the TPU gives up generality, the GPU gives up some peak efficiency on the one shape. Where a workload sits decides which pays.',
					'The interface is what makes the choice a plugin swap rather than a rewrite, so the framework above never learns which chip is underneath.',
					'You meet it when the same model runs on a TPU in one place and a GPU in another with no change above the line.',
				],
				requires: ['73'],
			},
			{
				id: '75',
				slug: 'tfrt-underneath',
				title: 'The runtime underneath',
				summary:
					'TFRT, sessions, graph optimization and fusion, and why a runtime switch ships behind a flag first.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Fusion is more work per pass over the data, and a flag that lets two paths run at once is a rollback you can reach in a second.',
				why: [
					'A graph executor exists because the compiled program does not schedule itself. Something has to find the ready operations, dispatch each to its kernel, and unblock the next, and every check and hand-off is on the critical path.',
					'A session wraps a graph with its variables, device mapping, and lifecycle, so a served model is a session created, fed, and torn down. That is what makes a runtime switch a session-level choice.',
					'Graph optimization runs above the executor so the runtime below sees a smaller plan. Fusion is the pass that pays because it removes the trips to memory, not the arithmetic.',
					'You meet it when a model moves to a new runtime behind a flag: the migration is reversible because the session selects the target.',
				],
				requires: ['74'],
			},
			{
				id: '76',
				slug: 'instrumentation-and-counters',
				title: 'Counters and instrumentation',
				summary:
					'Counters as a truth signal about a run, per-table validation, percentiles, and why one shared counter lies under multi-tenancy.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A counter is a cheap truth and a percentile is the tail a client feels, so the numbers a system exports decide what it can catch.',
				why: [
					'A counter is the cheapest truth about a run, so a pipeline keeps many, one per interesting thing. On its own it is trivia; instrumentation is the loop that compares it to a rule and acts.',
					'Validation belongs at the boundary, per table, so one bad input fails its own rows instead of the whole run. A per-table counter is what names the unit that failed.',
					'Percentiles beat averages because the mean hides the tail clients feel. A p99 exposes the slow end the average conceals.',
					"A shared counter lies under multi-tenancy: one tenant's burst raises the number for everyone, so the fix is to measure the work that competes for the device, not a single shared count.",
				],
				requires: ['75'],
			},
			{
				id: '77',
				slug: 'shedding-and-tuning',
				title: 'Shedding and tuning',
				summary:
					'Load as execution time rather than request count, shedding low-priority work at the knee, and tuning a metric by measurement.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Queue depth hides the work behind it, so the honest load signal is the same one a trading system uses: how much is actually in flight.',
				why: [
					'Load is measured as work, not requests, because one request can be trivial and the next enormous. Execution time of the queued work is the honest sum; queue depth cannot tell the two apart.',
					'The signal is normalized against a threshold so the shedding decision is one comparison and the tuning is one number a person can move.',
					'Shedding decides what not to do at the peak, deliberately, so the work that matters keeps its objective instead of the saturated device failing at random.',
					'You meet it when a service refuses low-priority work under load and the high-priority path still meets its target.',
				],
				requires: ['76'],
			},
			{
				id: '78',
				slug: 'defend-your-work',
				title: 'Defend your work',
				summary:
					'Each claim mapped to the concept that backs it, and the questions it invites: blast radius, did it land upstream, your role, why a flag first.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A senior answer is constraint, decision, trade-off, and a defensible result, the same shape a design review expects.',
				why: [
					'The page is a rehearsal because the work is judged out loud. Each claim is paired with the concept that backs it, so no result is stated without the mechanism.',
					'The blast radius is the real answer to where the engineering was: a small diff to an interface reaches everyone who depends on it, so the risk is the surface, not the lines.',
					'The honest upstream answer is stronger than a bold one, because it survives the follow-up: a closed request can still mean the change landed through an internal-first flow.',
					'Impact is answered with mechanism and direction before any figure, because direction is always defensible and a number you cannot trace is not.',
				],
				requires: ['77'],
			},
			{
				id: '79',
				slug: 'the-stack-build-and-version-control',
				title: 'The stack underneath: build and version control',
				summary:
					'The monorepo, Blaze and Bazel, Piper, and Copybara, and why a public tree trails an internal source of truth.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'A declared build graph and one history are the move a hot path makes: know exactly what changed, and rebuild only that.',
				why: [
					'A monorepo exists so a cross-project change is one commit, and the tree is never half-changed. Visibility is the other gain: every project can use every other with no version to pin.',
					'A declared graph of targets is what makes the build incremental and cacheable. Scanning for files can do neither reliably, which is why hermetic builds are enforced rather than hoped for.',
					'The one-way mirror is why the public tree trails the source of truth by design, so a closed pull request is not a verdict on the work.',
					'You meet it when a change appears as a filtered commit in the open tree: the internal tree is the source of truth and the public one is a delayed view.',
				],
				requires: ['46'],
			},
			{
				id: '80',
				slug: 'the-stack-clusters-monitoring-and-storage',
				title: 'The stack underneath: clusters, monitoring, and storage',
				summary:
					'Borg, Borgmon and Monarch, Colossus, Spanner, and Dremel: the floor a runtime runs on, from public sources.',
				languages: ['rust', 'python'],
				status: 'built',
				quantLens:
					'Placement, monitoring, and storage are the usual trade-offs: share the machine, watch the number, and know where the bytes rest.',
				why: [
					'A runtime is one job among many on a shared fleet, so a scheduler places it, enforces quotas, and restarts it elsewhere on failure. The runtime is shielded from which machine it is on.',
					'Monitoring is time series because a service is judged on how a number moves, not on one value. The store is what turns a counter into a signal you can watch.',
					'The storage floor answers different questions: Colossus holds the bytes, Spanner keeps a coherent database, and Dremel makes huge data legible in seconds.',
					'You meet it when a runtime reads its weights from a distributed filesystem and reports its health to a fleet-wide metric store.',
				],
				requires: ['48'],
			},
			{
				id: '81',
				slug: 'interview-drill',
				title: 'The interview drill: the questions and the answers',
				summary:
					'The questions an interviewer asks about this work, each with a short model answer built from public sources, and the public reference beside it.',
				languages: [],
				status: 'built',
				quantLens:
					'Constraint, decision, trade-off, result: the shape a design review expects, rehearsed before the room asks.',
				why: [
					'The drill is questions and short answers because a true answer is shorter than a vague one, and every claim here can be traced to a public page.',
					'Each answer has the same shape, the constraint, the decision, and the trade-off, so the mechanism carries the claim rather than the result.',
					'The recurring facts are the ones worth memorizing: the C boundary, additive against breaking, the buffer rules that avoid a copy, and the public repository as the honest source.',
					'You meet it when you say the answer out loud and it holds: the page is built to be rehearsed, not read.',
				],
				requires: ['78'],
			},
		],
	},
];
