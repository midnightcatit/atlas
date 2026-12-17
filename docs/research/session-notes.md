# Session notes: the Google PJRT work

This note summarizes what one long agent session adds to a new site section about the author's
Google work on the ML runtime stack. The session was mostly a résumé and interview-prep exercise,
but it pulled the actual design docs, commit history, and public API documentation behind the work,
so it carries real technical material. Everything here is paraphrased. No employer document, design
doc, or interview script is reproduced.

`docs/research/google-work.md` did not exist on `main` when this note was written, so the section
below is additive. When that file lands, reconcile the concept list here against it.

## 1. What the section is for

The author's own framing: the Google part of the résumé read as elementary ("drove significant
improvements in user engagement") while the work underneath was hard. The gap was not the work, it
was that he no longer remembered the details well enough to explain them. He said plainly that he
did not remember the numbers or the mechanisms and needed the docs to reconstruct them.

So the learning goal of the section is recovery, not self-promotion. The aim is to rebuild the
mental model of what the runtime actually did, why each design choice was made, and the vocabulary
to walk another engineer through it from first principles. The interview material that came out of
the session is a byproduct of that: once the mechanism is clear, the answer writes itself.

The work spans roughly 2023 to early 2025 and touches five threads: Local Inventory Ads serving,
the PJRT C API (allocator options and layouts), TFRT and a Waymo inference path, per-table counter
validation for a YouTube Ads pipeline, and a GPU load tracker for serving QoS. The section should
tell them as one stack, because they share the same boundary: a framework calls down through PJRT
to a device plugin, and the interesting decisions live at that seam.

## 2. How the work actually flowed

One framing point matters for honesty and for the section's tone. Changes were authored inside
Google first and re-landed on the public repos through the internal-to-external mirror (Copybara).
The public pull request for the allocator options work was closed, not merged, because the code
landed internally and was mirrored out. Internal and external trees had diverged on purpose, with
some pieces kept in house.

The section should describe the work as contributed to the OpenXLA and JAX runtime and published
through that internal-first flow, not as "merged upstream." An engineer reading the public repo will
find the commits; the claim that survives scrutiny is "the change is in the public tree," not "I
merged the PR." This is a teaching point in itself: public repos often trail an internal source of
truth, and reading a closed PR as a rejection is wrong.

## 3. Technical substance the section should teach

### PJRT as the device boundary

PJRT is the single device API that frameworks call, and each backend ships a plugin that implements
it. The useful idea for a reader is the split: a stable call surface on the framework side, and a
per-device implementation behind it, so a new accelerator is a plugin rather than a fork of every
framework. The section can use PJRT as the concrete example of the "one interface, many backends"
pattern that shows up all over systems work.

### The C API and its ABI

The interesting detail is that PJRT exposes a C ABI, a versioned struct of function pointers. Two
things the session surfaced are worth teaching:

- **Versioning.** Adding a new option type was an ABI-visible change and bumped the C API minor
  version. The section can teach why a C ABI needs explicit versioning and what counts as a breaking
  change versus an additive one.
- **Serialization at the boundary.** A layout object crossing the C boundary was being serialized
  and deserialized on every read. The fix wrapped the C layout in a type that holds a direct pointer
  to it, removing the round trip. This is a clean lesson in the cost of a language boundary and when
  a wrapper is better than a copy.

### XLA, allocators, and memory

The allocator options work is the best concrete hook for XLA. The change exposed GPU allocator
configuration through the C API: the allocator kind (BFC and the platform allocator), the async
CUDA allocator, a memory fraction, and a preallocate setting. The section can use this to teach what
an allocator does, why you would cap a memory fraction, and how an async allocator trades latency
for memory. Memory spaces are adjacent and worth a short treatment even though the session only
touches them through the allocator.

### External references and zero-copy buffers

A separate thread added an external-reference mechanism so buffers could be shared without copying:
an opaque data pointer on the buffer plus reference counting, with the reference vector held inside
the wrapper. The author collaborated on that design rather than leading it, and implemented the C++
reference-counting side. The section can teach zero-copy as a contract: who owns the memory, when it
is safe to release, and why a reference count is the price of not copying.

### TFRT and the Waymo inference path

TFRT is the runtime layer under the graph. The session's example is a flag that switches a model's
serving path onto a TFRT session: a boolean in the model's parameter proto, a session-options change
that selects the TFRT target, and a device-manager lifecycle fix that broke a circular initialization
dependency by creating the local device manager before the session. Graph passes fused a convolution,
a bias add, and an activation into one GPU kernel. The section can teach graph-level operator fusion
and why runtime selection is a feature flag first, so later changes can be tested against both paths.

### TPU

The TPU shows up as precedent rather than as a project. The GPU load tracker was modeled on an
existing TPU load tracker, and TPU usage reporting exists as internal reading material. The section
can use TPU to explain why the same load-shedding idea appears on more than one accelerator and how a
metric designed for one device informs the design for another.

### Counters and instrumentation

The table-validation project is the instrumentation story. It added counters that check pipeline
outputs table by table, so a whole-pipeline failure becomes a localized one. The design weighed
in-Flume stages against plain out-of-Flume functions and against a standalone counter collection,
and it shipped behind three independent flags so validation, the production move, and email alerts
could be turned on and off separately. Monitoring ran on the in-house stacks (Borgmon and Monarch).
This is a strong teaching case for validating data at boundaries and for reversible rollout.

### Performance and QoS

The GPU load tracker is the performance story. It modeled load as the cumulative GPU execution time
of queued work, normalized to a zero-to-one range by a configurable threshold, collected through the
existing load-info collector, and exported through the metrics pipeline. It lived at the PJRT layer
so it stayed compatible with the serving selector above it. The design rejected a simpler pending
request counter because that counter misbehaves under multi-tenancy: one saturated batch queue would
throttle every tenant. The section can teach why an execution-time signal beats a queue-depth signal,
and why a shared counter is a multi-tenancy trap.

### In-house infrastructure worth naming

The design docs name the internal systems the work actually touched: the storage and compute stack
(Flume, CNS, GCL config), the serving path (GWS, RASTA, Admixer), the RPC and serialization layer
(Stubby, protocol buffers), the monitoring stacks (Borgmon, Monarch), and the tooling around it. The
section can mention these as the environment, described by role rather than by internal detail.

### A gap to fill deliberately

Sharding is not covered by the session. If the section promises sharding, it has to come from the
public PJRT and XLA material rather than from this transcript. Do not imply the author shipped
sharding work; treat it as background the reader needs to understand the runtime.

## 4. Interview angle: what to cover, not what to memorize

The session settled on a spoken format that is worth turning into a section on how to talk about
systems work: first-person narration, one project per story, and a fixed arc of problem,
investigation, technical work, trade-offs, and impact. Specifics carry it (real function and file
names, real flags, real metrics), and each story pre-empts the obvious challenge question instead of
waiting for it.

The questions the prep anticipated, which the section can list as topics to be ready for:

- **"This sounds like a small change. Where was the engineering?"** The answer is the boundary and
  the blast radius: an ABI change, a serialization round trip, a startup-order dependency.
- **"Did you merge this upstream?"** The honest answer is the internal-first mirror. Teach the reader
  to answer it directly rather than dodge.
- **"What was your specific role?"** Ownership differs per doc: authored the design in some, led in
  others, implemented or collaborated in others. The section should model that honesty, because a
  vague "I led it" collapses under one follow-up.
- **"Why execution time instead of queue depth, and why not a shared counter?"** The multi-tenancy
  answer above.
- **"Why a flag first?"** Reversibility and testing against both paths during migration.
- **"What did the rollout look like?"** Staged ramps, separate flags per effect, and a cleanup pass
  that deleted the old path.

The recurring theme for a reader: senior answers are constraint, decision, trade-off, and a
defensible result. Activity verbs and unsourced percentages read junior no matter how hard the work
was.

## 5. Relationship to google-work.md

That file was absent on `main` at the time of writing. When it exists, check it against this list:

- **Concepts this note adds:** the PJRT C ABI and its versioning, layout serialization at the
  boundary, external references and reference counting, GPU allocator options, TFRT session
  selection and device-manager ordering, graph-pass fusion, per-table counter validation with
  reversible flags, and execution-time load as a QoS signal.
- **Concepts this note does not support:** sharding (absent), and any claim that the work was merged
  upstream (it was mirrored).
- **Numbers to treat carefully:** the session found the same project carrying different figures in
  different prep documents, and the author confirmed which one was real for each. The section should
  cite only the confirmed figure per project, and describe direction rather than repeat a number it
  cannot source.

## 6. Cautions for a public page

Two rules carried through the session and should carry into the site. First, several figures are
internal experiment results; the session itself flags that Google policy restricts sharing internal
metrics, so publish mechanisms and directions, and clear any exact internal number before it goes
public. Second, keep the honesty line the session drew: name what was authored, led, implemented, or
collaborated on, and do not upgrade a contribution into ownership. A section that teaches the stack
accurately and models that honesty is more useful, and more credible, than one that inflates it.
