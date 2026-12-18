---
tier: working
domain: hardware
kind: mechanism
related: [device kernel, gpu, batching, throughput]
last_reviewed: 2026-12-18
---

The round trip that hands work to a [[GPU]] and starts it, costing microseconds before any compute happens.

## In plain terms

:::plain[In plain terms]
Handing work to a GPU and starting it costs a round trip before any compute happens. The host prepares the work, sends it across the bus, and the device picks it up and begins. For a large job that overhead is nothing; for a small one it is the whole cost, and the device sits idle more than it works. Keeping the device busy means giving it enough work per hand-off.
:::

## A concrete example

A [[kernel launch]] costs a few microseconds of overhead before any arithmetic runs. Add two arrays of a million numbers and that overhead is trivial beside the work; add two arrays of a hundred numbers and the launch dominates, so the whole thing runs faster on the CPU. The fix on the serving side is to batch: collect many requests and hand them to the device in one go, so one launch covers a lot of work and the overhead is shared.

## Where you meet it

You meet kernel launches in every GPU program, from CUDA and PyTorch to a machine-learning inference service, where the difference between one request per launch and a batch per launch decides throughput. The overhead is why a GPU is a poor fit for small, serial work and a great fit for large, parallel work, and why a serving system spends effort filling each launch. The [[device kernel]] is the code that runs; the launch is the cost of getting to it.

## Related terms

- [[device kernel]]
- [[gpu]]
- [[batching]]
- [[throughput]]

## Used in

- [25 Hardware acceleration](/low-latency/hardware-acceleration)
- [Build an inference service](/build/inference-service)
