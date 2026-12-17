# The ML runtime work: a teaching spec

Research and spec. December 2026. This is a plan for a new site section that teaches the
machine-learning runtime work from the ground up, for two readers: someone relearning the
material as a beginner, and someone preparing to defend the work in a technical interview.

The section teaches concepts, not a career. Every page explains how the technology works using
public sources. The mapping from a work claim to the concept a reader must understand to defend
it is the spine, and it is what this document is really about. No employer document, script,
screenshot, metric, or internal system name belongs in the section or in this spec, and none is
reproduced here. The sources for this spec were read in a scratch directory and kept out of the
repository.

## The reader

Two readers share these pages. The first is the one this site is built for throughout: the person
who was never handed the mental model, who can use JAX and a GPU but not explain what sits between
the Python and the silicon. For them the section has to start at what a compiler and a runtime are
and climb. The second reader has the model but needs to say it out loud under pressure: they want
each idea stated plainly, with the one or two follow-up questions an interviewer will ask, and an
honest boundary between what they built and what the team built.

Both readers need the same property: no hand-waving. A claim that cannot be explained down to the
mechanism is a claim the section does not make.

## 1. What the work was

One paragraph, at resume-bullet level: contributed to the open-source PJRT C API in OpenXLA, the
interface JAX uses to reach hardware accelerators, by adding plugin static linking for ABI safety,
GPU allocator configuration, and a zero-copy buffer path built on C-level reference counting, along
with a layout wrapper that removed per-call serialization. Separately, enabled TFRT sessions in an
on-vehicle GPU inference pipeline and wired in TensorFlow's graph optimizer so operator fusion
survived the migration, work that unblocked a runtime and ahead-of-time compilation move. On the
infrastructure side, re-architected per-table counter validation in a large ads export pipeline so
a single bad table stopped failing the whole run, and built a GPU load signal for a shared inference
service so low-priority work could be shed at peak.

The technology here is open source (XLA, PJRT, and TFRT are public projects). The framing stays at
what the work was about. The employer context is kept general.

### The claims spine: each claim, and the concept that defends it

Every claim in the relevant resume bullets, mapped to the concept a reader must hold to explain it
without notes. This table is the section's outline.

| Resume claim (paraphrased) | Concept a reader must hold to defend it | Taught on |
| --- | --- | --- |
| Shipped core pieces of the open-source PJRT C API that JAX uses to reach accelerators | what a runtime is; PJRT as the plugin interface; PjRtClient | `pjrt-the-plugin-interface` |
| Added static linking for ABI-safe plugins | the C API as a stable boundary; ABI and versioning; how a plugin is loaded | `buffers-and-the-c-api` |
| Added GPU allocator configuration (allocator kind, memory fraction, preallocation) | device memory; memory spaces; what an allocator is | `memory-and-transfer` |
| Added zero-copy buffer handling through C-level reference counting | buffers and lifetime; transfer; external references | `memory-and-transfer` |
| A layout wrapper removed per-call serialization of layout data | what a buffer is; layouts and shape specialization; cost of a boundary crossing | `execution-and-shapes` |
| Enabled TFRT sessions in an on-vehicle GPU inference pipeline (session switch and lifecycle) | TFRT as the runtime underneath; execution; sessions | `tfrt-underneath` |
| Wired in graph optimization to fuse Conv2D, BiasAdd and ReLU into one GPU kernel | a graph and a program; operator fusion; execution; GPU against TPU | `tfrt-underneath` |
| Unblocked a runtime migration and ahead-of-time compilation | execution; compilation and when it happens; shape specialization | `execution-and-shapes` |
| Re-architected per-table counter validation so one bad table did not fail the run | counters; instrumentation; validating a pipeline | `instrumentation-and-counters` |
| Built GPU load shedding and QoS from a direct utilization signal | load as a signal; instrumentation; scheduling and priority | `shedding-and-tuning` |
| The latency and utilization gains from load shedding | performance work; load tracking; the difference between queue depth and work | `shedding-and-tuning` |
| Search ads experiment on local-inventory pickup messages | not a runtime concept (a product experiment); see the honest notes | not in this section |
| Skills line: JAX, PJRT, XLA, TFRT, MLIR | the whole rung ladder below | all pages |

## 2. The concept list, beginner upward

Twenty-seven concepts, in the order the section teaches them. Each is one line: what it is and why
it matters for the work above. The section groups them into rungs, and each page covers a rung.

**Rung 1, the ground floor.**

1. **A program.** An ordered description of work to do. Everything else is machinery for getting a program onto hardware and back.
2. **A graph.** A program written as a tree or a DAG of operations rather than a list of steps. A graph is what an optimizing compiler wants to see, because it makes independent work visible.
3. **A compiler.** A program that reads a program and writes a better one for a target. It trades translation time for faster execution.
4. **A runtime.** The system that runs the compiled program, allocates its memory, moves its inputs and outputs, and schedules it on a device. The compiler decides what to run; the runtime decides when, where, and with what.

**Rung 2, XLA and its representation.**

5. **XLA.** The Accelerated Linear Algebra compiler: it takes a model graph and produces a target-optimized executable, fusing operations and reusing memory to cut time and footprint.
6. **HLO and StableHLO.** HLO (high-level operations) is XLA's operation set, the intermediate representation the compiler passes operate on; StableHLO is the versioned, portable form that frameworks emit so a compiler and a framework can evolve apart.
7. **Compiler passes.** Target-independent rewrites (common-subexpression elimination, fusion, buffer analysis) followed by target-specific ones, and finally code generation, often through LLVM.
8. **Shape specialization.** Compiling for the concrete shapes a program actually uses, which lets the compiler fold constants and pick better kernels; compiling for unknown shapes costs the optimization.

**Rung 3, the plugin boundary.**

9. **PJRT.** The uniform device API for the ML ecosystem: frameworks call PJRT, and each device supplies a device-specific implementation behind it.
10. **A plugin.** The device-specific implementation (GPU, TPU, CPU, a custom chip) that satisfies the PJRT contract. The framework stays unaware of which device it is talking to.
11. **PjRtClient.** The object that owns all communication with one plugin: it owns the devices, the memory spaces, and the compile-and-execute calls.
12. **PjRtBuffer.** The handle to a piece of data living on a device, with a shape, a memory space, and a lifetime the framework must manage.
13. **The C API as a stable boundary.** PJRT is defined in C so that a framework in one language and a plugin in another can meet without sharing a C++ ABI. The boundary is what lets versions move independently, and it is the reason a plugin can be linked rather than only loaded.

**Rung 4, memory and movement.**

14. **Device memory.** The memory physically attached to the accelerator, separate from host (CPU) memory, limited, and the scarce resource the whole design competes for.
15. **Memory spaces.** Named places memory can live (pinned to one device, or unpinned and reachable across devices); the model that lets a buffer be described by where it lives, not only by what it holds.
16. **Transfer.** Moving data between host and device, or between devices. The cost the whole buffer design exists to avoid, because a copy is a stall.
17. **Donation.** Handing a buffer's storage to an operation and giving up your ownership of it, so the runtime can write in place instead of allocating a second buffer.
18. **External references.** A way to lend a device buffer to another framework (for zero-copy on CPU, or an interchange buffer on GPU) while keeping it alive. Lifetime across the boundary is the hard part, and it is why reference counting sits under the design.

**Rung 5, scale and hardware.**

19. **Execution.** Taking a compiled executable plus device buffers and running it, usually asynchronously, and getting the results back as buffers.
20. **Sharding.** Splitting a program and its data across many devices so one logical computation runs in parallel, with each device holding a slice.
21. **Collectives.** The coordinated operations hardware uses to combine shards (all-reduce and friends), which exist because once work is split, partial results must be reconciled.
22. **TPU against GPU.** Two accelerator models with different strengths: a TPU is built around a systolic array for dense matrix math with large fast interconnects; a GPU is far more general with a mature kernel ecosystem. The same compiler and the same plugin API can target both, which is the point of PJRT.

**Rung 6, underneath and around.**

23. **TFRT.** TensorFlow Runtime, the execution layer under parts of the stack: it schedules and dispatches compiled kernels and is where ahead-of-time execution paths land. The runtime a plugin's executable actually runs on.
24. **Counters.** Numeric tallies a pipeline computes about its own output (row counts and the like). A cheap truth signal about what a run produced.
25. **Instrumentation.** Turning those counters into a signal a system can act on: collecting them, comparing them to a rule, exporting them as a metric, and alerting on the difference.

**Rung 7, performance.**

26. **Load tracking.** Measuring how much real work is queued for a device (not how many requests), normalizing it, and using it to decide when to shed. The signal that separates a busy device from a stalled neighbor.
27. **Tuning.** Adjusting knobs (allocator settings, kernel choices, scheduling) to move a performance metric without changing the program's output.

## 3. Proposed site structure

The material is a case study of one system, not a foundation of the machine, so it does not belong
inside the existing bottom-up spine as another numbered track. It fits beside the design section as
its own area, `/runtime`, with its own data file and the same page machinery.

### W1. Placement: a new area beside `/design`

**Decision.** Add `/runtime` as a top-level area, parallel to `/design`, driven by its own typed
data in `packages/curriculum/src/runtime.ts`. Do not add it as a track in `tracks.ts`.

**Why.** The spine is ordered low to high by the machine (gates to operating system to network) and
every module assumes the ones above it. This material is a tour of one software stack at the
systems level, so inserting it into that numeric order would misplace it. Siting it beside `/design`
keeps the spine honest and reuses the section machinery the site already has for a grouped,
faceted body of pages. The concept pages link back into the spine wherever a foundation already
exists, so a reader who does not yet know what a kernel is can drop into the relevant module and
come back.

**One consequence.** A handful of these concepts already have a home in the spine (compilation,
memory hierarchy, ILP). The runtime pages should link to those modules rather than repeat them. The
new material is the runtime-specific half: PJRT, buffers, memory spaces, TFRT, and the crossing
costs.

### W2. Data: one typed file, rendered like the designs

**Decision.** Hold the section as typed data: ordered pages, each with `id`, `slug`, `title`,
`rung`, `summary`, the concept ids it teaches, and a status. Render the nav, the ordering, and a
small concept-to-page map from that data, the way `designs.ts` and `tracks.ts` drive theirs.

**Why.** The site's rule is that the spine is data and the site renders it, never invents structure
in a page. This section follows the same rule so its map cannot drift from its pages.

### W3. The pages, with slugs

Each page carries the site's own voice rules (a plain-terms callout, inline terms into the
glossary, figures, no em dashes) and ends with a short "defend it" block: the claim, the concept,
and one sentence a reader could say out loud.

| Slug | Title | Covers | Concepts |
| --- | --- | --- | --- |
| `/runtime` | The runtime work | Why the section exists, how to read it, and the claims spine as a table | all |
| `compilers-and-runtimes` | What a compiler and a runtime are | program, graph, compiler, runtime | 1-4 |
| `xla-and-hlo` | XLA and its operations | XLA, HLO and StableHLO, passes, shape specialization | 5-8 |
| `pjrt-the-plugin-interface` | PJRT, the plugin interface | PJRT, plugins, PjRtClient | 9-11 |
| `buffers-and-the-c-api` | Buffers and the C boundary | PjRtBuffer, the C API as a stable boundary, linking and ABI | 12-13 |
| `memory-and-transfer` | Device memory and movement | device memory, memory spaces, transfer, donation, external references | 14-18 |
| `execution-and-shapes` | Execution and shapes | execution and async, shape specialization in practice | 19, 8 |
| `sharding-and-collectives` | Sharding and collectives | sharding, collectives | 20-21 |
| `backends-tpu-and-gpu` | Two backends: TPU and GPU | TPU against GPU; what stays the same across both | 22 |
| `tfrt-underneath` | The runtime underneath | TFRT, sessions, graph optimization and fusion, ahead-of-time | 23 |
| `instrumentation-and-counters` | Counters and instrumentation | counters, instrumentation, validating a pipeline | 24-25 |
| `shedding-and-tuning` | Shedding and tuning | load tracking, scheduling and priority, tuning | 26-27 |
| `defend-your-work` | Defend your work | the claims spine as flashcards: claim, concept, one-line answer | all |

### W4. Voice and registers

**Decision.** One page template, the long version by default, and an "In a hurry" collapse that
keeps the plain-terms callout, the key figure, and the "defend it" block. Reuse the module register
already in the site.

**Why.** The two readers want different depths of the same material, and the collapse is the site's
existing answer to that. Interview pressure rewards the short form; relearning rewards the long one.

### W5. Figures

**Decision.** Three figures carry the section, drawn with the existing engines: a layer diagram of
framework to PJRT to plugin to device (Svelte Flow), a buffer lifetime diagram showing transfer,
donation and an external reference (Svelte Flow), and a load-versus-throughput plot that shows
queue depth and execution-time load diverging under multi-tenancy (Layerchart).

**Why.** Each one is a claim the prose alone states weakly: the boundary in the stack, the lifetime
rules that are easy to get wrong, and why counting requests is the wrong load signal.

## 4. Honest notes

### What is public and safe to teach

The technology is open source, so the concepts and their names are public and citable: XLA and its
HLO/StableHLO representation, PJRT and its components (PjRtClient, PjRtBuffer, memory spaces,
executables), the C API as the boundary, TFRT, MLIR, Grappler and operator fusion, and the OpenXLA
repository itself. The public OpenXLA documentation describes the interface, the plugin mechanism,
and the architecture, and the repository holds the C API header and its changelog. The public
TensorFlow documentation describes graph optimization and fusion. All of these are usable sources.

The work on the PJRT C API is verifiable in the public OpenXLA repository: the static linking,
allocator configuration, external-reference and layout work landed as public commits there. A page
may say so and link to the repository. It must not paste a design doc, a diff, or a commit message.

### What must stay general because it is internal

Four areas must be taught as concepts only, with no employer specifics:

- **The on-vehicle inference pipeline.** The customer, the model, the vehicle configuration, and
  the config flag are internal. Teach the concept (a session switch, a runtime migration, fusion
  through the graph optimizer, ahead-of-time compilation) without naming the product or the model.
- **The ads export pipeline.** The pipeline name, the specific validation functions, the proto
  schema, and the internal monitoring system are internal. Teach table-level validation and
  per-counter rules generically.
- **The shared inference service and its load signal.** The service, the internal metric name, and
  the internal monitoring stack are internal. Teach execution-time load and shedding as concepts.
- **The ads experiments.** The experiment codes, the message strings, the serving functions, and the
  internal proto are internal. The local-inventory pickup work is a product experiment, not a
  runtime concept, and does not belong in this section at all.

Internal system names that appear elsewhere in the resume (monitoring, log processing, configuration
and storage systems) stay out of the section. Where a concept needs a name, use the public one.

### Claims that need a public source to be defensible

- **The PJRT C API work (static linking, allocator config, zero-copy, the layout wrapper).** Public
  and defensible, with the OpenXLA repository as the source. A reader can point to the code.
- **TFRT sessions in an on-vehicle pipeline, the graph fusion, and the ahead-of-time migration.**
  The runtime and the optimizer are public; the deployment is not. The concept is teachable, the
  specific integration is not publicly verifiable, so the section states the concept and marks the
  deployment as internal.
- **Per-table counter validation.** No public source: this is internal pipeline infrastructure.
  Teach the concept, keep the pipeline general.
- **GPU load shedding.** No public source for the service or its metric. The concept (load as
  execution time rather than request count) is public knowledge; the implementation is internal.
- **The ads experiment results.** Internal, and a product result rather than a runtime one. Out of
  scope for this section.

### One claim to leave out

One preparatory document frames the work with project and model names that the resume and the
design documents do not support, describing a scope the source material does not show. It reads as
an answer written for a different role, not a record of this work. The section must not teach or
repeat that framing, because it would not survive a technical follow-up. The spine uses the resume
bullets and the design documents, which agree with each other.

### No source content, and how that is checked

This spec and the section it describes contain original prose only. No employer document, interview
script, design doc, code, metric, or internal identifier is reproduced, and none was committed.
Before the pull request, the diff is grepped for the source filenames and for any long quoted
passage, and the check is reported in the pull request body.

## Sources

1. OpenXLA, "PJRT: Uniform Device API". https://openxla.org/xla/pjrt
2. OpenXLA, "PJRT C++ Device API overview". https://openxla.org/xla/pjrt/cpp_api_overview
3. OpenXLA, "Develop a New PJRT Plugin". https://openxla.org/xla/pjrt/pjrt_integration
4. OpenXLA, "XLA architecture". https://openxla.org/xla/architecture
5. OpenXLA, "XLA". https://openxla.org/xla
6. OpenXLA, StableHLO. https://openxla.org/stablehlo
7. OpenXLA/xla repository, PJRT C API header and changelog. https://github.com/openxla/xla/tree/main/xla/pjrt/c
8. TensorFlow Runtime (TFRT) repository. https://github.com/tensorflow/runtime
9. TensorFlow, "TensorFlow graph optimization with Grappler". https://www.tensorflow.org/guide/graph_optimization
10. LLVM Project. https://llvm.org/
11. MLIR. https://mlir.llvm.org/
