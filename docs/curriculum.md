# Curriculum

The spine, ordered from the bottom up. Each module is a deep dive, a lab, and a chart. Modules are built one at a time; the site reads this list from `packages/curriculum/src/tracks.ts`, which is the machine-readable copy, and this file is the human one. Keep the two in step.

The order is a dependency order, not a ranking. A module assumes the ones above it.

## Track 0: On-ramp

Six short modules for the reader who has never written a program. They are the first six on the spine, use no code, and give the floor that module 06 assumes. Each one answers a single question in plain words, uses one analogy and real numbers, and ends at the module where the idea gets real. The ids run from 00 to 05, and the spine continues from 06.

| # | Module | What it covers |
|---|--------|----------------|
| 00 | What a computer does | Input, rules, and output. A light switch as one bit, two staircase switches as a decision, and why the machine is exact rather than clever. |
| 01 | What a program is | Instructions in order, decisions, and repeats. Why it is written in a human language first, and how the same program looks as plain steps and as Python. |
| 02 | Memory: the numbered shelf | Addresses and values, store and load, and the real cost of reaching farther for a value. |
| 03 | What a network is | Two machines with addresses, the packet as an envelope, and why distance in fibre is real time. |
| 04 | What a server is | A program that waits for asks, the port as a numbered door, and the three reasons to run one. |
| 05 | What latency is, and why it matters | The wait for one request against a deadline, throughput as a different number, and the ladder from a cache hit to an ocean round trip. |

## Track 1: Foundations (the ground floor)

Everything above rests here. If these are shaky, everything above is memorized rather than understood.

| # | Module | What it covers |
|---|--------|----------------|
| 06 | Bits and gates: from a switch to a working machine | A bit as a voltage, a transistor as a switch, gates from transistors, and how gates compose into an adder and a latch. Ends with a machine that computes. |
| 07 | Boolean algebra and combinational logic | Truth tables, simplification, decoders, multiplexers, and why a circuit with no clock is a function. |
| 08 | Sequential logic: clocks, latches, flip-flops, state machines | Feedback, why a clock exists, setup and hold, metastability, and finite state machines as the skeleton of control. |
| 09 | Number systems and arithmetic circuits | Two's complement, overflow, fixed point, adders, comparators, and multipliers. How arithmetic is actually built. |
| 10 | Instruction set architecture: the machine's contract | Registers, the ISA as an interface, addressing modes, and the split between what the ISA promises and how it is implemented. |
| 11 | Microarchitecture: pipelines, hazards, out of order | Fetch, decode, execute, the pipeline, hazards, forwarding, branch prediction, speculation, and why IPC is not clock speed. |
| 12 | The memory hierarchy: caches, locality, the latency gap | The gap between a register and DRAM, caches as the fix, locality, associativity, replacement, and the numbers that define performance work. |
| 13 | Virtual memory: pages, TLB, protection | Address translation, page tables, the TLB, faults, and how the OS gives every process its own machine. |
| 14 | Storage and I/O: disks, SSDs, DMA, buses | Persistence, the I/O path, interrupts versus polling, DMA, and the cost of crossing from CPU to device. |

## Track 2: Systems

The machine with an operating system and a network on top.

| # | Module | What it covers |
|---|--------|----------------|
| 15 | The operating system: processes, threads, scheduling, syscalls | The kernel boundary, context switches, the scheduler, and what a system call really costs. |
| 16 | Concurrency and the memory model | Threads, data races, atomics, fences, the C++ and Rust memory models, and what "happens-before" buys you. |
| 17 | Systems programming in C and Rust | Manual memory, ownership, RAII, undefined behaviour, and why these two languages own the low-latency world. |
| 18 | Networking: from wires to sockets | Frames, packets, TCP and UDP, the socket API, and the latency path from NIC to application. |
| 19 | The kernel network stack and kernel bypass | Interrupts, NAPI, copy costs, then DPDK, AF_XDP, io_uring, and RDMA. Where the microseconds hide. |
| 20 | Compilers, linkers, and runtimes | Source to machine code, optimization passes, linking, loading, and what the compiler is allowed to assume. |
| 21 | Performance engineering | Profiling, `perf`, cache effects, false sharing, SIMD, and measuring instead of guessing. |

## Track 3: Low-latency systems (quant-native, framed as systems)

| # | Module | What it covers |
|---|--------|----------------|
| 22 | Measuring time | Monotonic clocks, the TSC, latency versus throughput, and percentiles that do not lie. |
| 23 | Lock-free data structures and the ring buffer | The single-producer single-consumer ring, memory ordering, cache-line padding, and why locks are not always the enemy. |
| 24 | NUMA, memory pools, and allocation-free paths | Non-uniform memory, first touch, huge pages, and removing the allocator from the hot path. |
| 25 | Hardware acceleration: FPGAs, SmartNICs, GPUs | When to move work off the CPU, and the shape of a hardware pipeline. |
| 26 | The trading path: feed handlers, gateways, sequencing | How a market data and order path is assembled, and where each stage spends its time. |

## Track 4: Quant foundations (the lens)

| # | Module | What it covers |
|---|--------|----------------|
| 27 | Probability and stochastic processes | The tools the rest of quant is written in, motivated by prices. |
| 28 | Numerical methods and floating point | IEEE 754, error, stability, and why the naive formula is often the wrong one. |
| 29 | Market microstructure and order books | The limit order book, the matching rules, and the mechanics behind a quoted price. |
| 30 | Matching engines and exchange protocols | How an exchange matches, the wire protocols, and what a co-located participant actually talks to. |
| 31 | Backtesting, execution, and risk systems | Turning a signal into orders without fooling yourself. |

## Track 5: The physical world

The layers below the wire: how a bit becomes an electromagnetic wave and comes back, over copper, radio, and light. Everything above assumes the signal arrives. This track is how, and what the medium costs. These modules are planned.

| # | Module | What it covers |
|---|--------|----------------|
| 32 | Radio and signals: bits in the air | Carrier waves, modulation, bandwidth, antennas, and how a bit becomes an electromagnetic wave and back. |
| 33 | Ethernet and the physical layer | Encoding on the wire, links and PHYs, and how a frame physically moves between two ports. |
| 34 | WiFi and 802.11 | Contention, the MAC, channels, and why wireless latency is bursty. |
| 35 | Bluetooth and BLE | Pairing, piconets, the low-energy profile, and where it is used. |
| 36 | Cellular: 4G, 5G, and the radio access network | Cells, handover, the radio access network, and the latency from phone to core. |
| 37 | GPS, satellite, and positioning | Time of flight, trilateration, and why the clock is the whole trick. |

## Track 6: Software engineering

The other half of building software: the ideas and tools that are not about the machine but about the code. Algorithms, design, testing, data, distribution, security, and running a service. This track turns "understand computers" into "build anything". These modules are being written.

| # | Module | What it covers |
|---|--------|----------------|
| 38 | Linear structures and hashing | Arrays, linked lists, hash tables, and the memory layout behind them. |
| 39 | Trees and heaps | Binary search trees, balanced trees, and the heap behind a priority queue. |
| 40 | Graphs | Representations, depth-first and breadth-first search, and shortest paths. |
| 41 | Sorting | The comparison bound, merge sort and quicksort, heapsort, and the hybrids. |
| 42 | Searching | Binary search and the variants that find a key, a bound, or an answer. |
| 43 | Complexity and the cost of code | Big O, the cost model, amortised analysis, and the constant when n is small. |
| 44 | Software design: abstraction, modules, interfaces | Decomposition, coupling and cohesion, and the patterns that keep a system changeable. |
| 45 | Testing and correctness | Unit, property, and integration tests, fuzzing, and how to trust the code. |
| 46 | Version control, builds, and dependencies | Git, branching, reproducible builds, and CI. |
| 47 | Databases and data modeling | The relational model, indexes, transactions, and where to use a store that is not relational. |
| 48 | Distributed systems | Consistency, replication, partitioning, consensus, and idempotency. |
| 49 | Security and cryptography | Hashing, symmetric and asymmetric crypto, TLS, auth, and the bugs that leak data. |
| 50 | Web, APIs, and protocols | HTTP, REST, gRPC, GraphQL, sessions and tokens. |
| 51 | Operating a service | Deploy, observability, SLOs, incidents, and on-call. |

## Build it

Guided, end-to-end projects that tie the spine together: a URL shortener, a key-value store, a tiny compiler, a matching engine, and an inference service. Each one pulls in several modules and produces a running thing you understand from the wire up. The list lives in `packages/curriculum/src/projects.ts`.

## System design

Classic design-a-system problems worked through the way a senior engineer would on a whiteboard: requirements, then the API, the data model, the scaling, and the failure modes, with the parts linked back to the modules and the journeys. A rate limiter, a news feed, a chat service, a metrics pipeline, a payment system, and a search service. The list lives in `packages/curriculum/src/designs.ts`.

## Track 7: Cloud foundations

The primitives of cloud computing, provider-agnostic. Not "this is how AWS works", but the concepts that are true across AWS, GCP, Cloudflare and Azure, each with its equivalents. These modules are being written.

| # | Module | What it covers |
|---|--------|----------------|
| 52 | The cloud model | Regions, zones, tenancy, control and data plane, shared responsibility. |
| 53 | Compute: VMs, containers, serverless | The three shapes of compute and when each fits. |
| 54 | Storage: object, block, file | The three storage primitives, durability versus availability, tiers. |
| 55 | Cloud networking | VPCs, subnets, load balancers, DNS, CDN, private connectivity. |
| 56 | Managed data stores | Relational, key-value, document, wide-column, warehouse, cache, search. |
| 57 | Messaging and streaming | Queues, pub/sub, event buses, streams, delivery guarantees. |
| 58 | Identity and secrets | IAM, roles, service accounts, secret stores. |
| 59 | Observability and operations | Logging, metrics, tracing, configuration. |
| 60 | Reliability and disaster recovery | Multi-zone, backups, failover, recovery objectives, drills. |
| 61 | Cost as a design constraint | The pricing models and how cost shapes architecture. |

## Track 8: Foundations of the field

The connective layer the whole site rests on: the few numbers, the few trade-offs, the abstraction stack, and the reasoning method that generate everything else. These modules are being written.

| # | Module | What it covers |
|---|--------|----------------|
| 62 | The numbers that define everything | Latency and throughput, and the speed of light, each with an interactive. |
| 63 | The trade-offs | Consistency, latency, cost, area, and what you give up for each. |
| 64 | The abstraction stack | From electricity to a distributed system: what each layer hides and costs. |
| 65 | The reasoning method | A repeatable way to answer any design question, worked once in full. |
| 66 | The master pipeline | The whole field as one linear view, so nothing is unmapped. |

## Track 9: Runtimes and accelerators

The machinery between a model and the silicon: the compiler that turns a program into a graph, XLA that rewrites that graph for a target, PJRT that carries the result to whatever accelerator is plugged in, the buffers that cross the boundary, execution and the scale across devices, the runtime underneath, the performance work, and the stack the whole thing runs on. Written for the reader who can call a framework but cannot yet say what sits between the code and the hardware.

| # | Module | What it covers |
|---|--------|----------------|
| 67 | The runtime work: the whole story in one pass | The problem the work was about, where the compiler ends and the runtime begins, how the modules fit together, and one honest line on the role. |
| 68 | The compiler and the runtime | A program, a graph, a compiler that rewrites it, and a runtime that schedules it, and the boundary between them. |
| 69 | XLA and HLO | Lowering a model graph to HLO, the compiler passes, fusion, and shape specialization. |
| 70 | PJRT, the plugin interface | One device interface, a plugin per backend, and the PjRtClient that owns the conversation. |
| 71 | Buffers and the C API | PjRtBuffer, the C API as a stable boundary, the versioned struct, transfer, donation, external references, and lifetime across the boundary. |
| 72 | Execution and shapes | Running a compiled executable, asynchronous dispatch, the barrier, and why a new shape recompiles. |
| 73 | Sharding and collectives | Splitting a program and its data across devices, and the all-reduce family that joins the partial results. |
| 74 | Two backends: TPU and GPU | The two accelerator models, why they differ, and the one plugin contract both satisfy. |
| 75 | The runtime underneath | TFRT, sessions, graph optimization and fusion, and why a runtime switch ships behind a flag. |
| 76 | Counters and instrumentation | Counters as a truth signal, per-table validation, percentiles, and why a shared counter lies. |
| 77 | Shedding and tuning | Load as execution time rather than request count, shedding at the knee, and tuning by measurement. |
| 78 | Defend your work | Each claim mapped to the concept that backs it, and the questions it invites. |
| 79 | The stack underneath: build and version control | The monorepo, Blaze and Bazel, Piper, and Copybara as the one-way mirror. |
| 80 | The stack underneath: clusters, monitoring, and storage | Borg, Borgmon and Monarch, Colossus, Spanner, and Dremel, from public sources. |
| 81 | The interview drill | The questions an interviewer asks about this work, each with a short model answer and the public source beside it. |
