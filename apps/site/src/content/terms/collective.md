---
tier: working
domain: machine learning
kind: mechanism
related: [all-reduce, sharding, gpu, kernel launch]
last_reviewed: 2026-12-18
---

An operation a group of devices runs together, such as [[all-reduce]], which combines a value from every device. It finishes only when the last device in the group arrives.

## In plain terms

:::plain[In plain terms]
A collective is one operation that many devices perform as a group. Each device contributes a piece, the group combines them, and every device ends up with the same answer. Because they run together, the slowest device sets the pace: the whole group waits for the last one to arrive. It is how a cluster of accelerators trains a model too big for any single chip, by summing their work at every step.
:::

## A concrete example

Training a model on eight GPUs, each holds a partial gradient and the group needs the total. A ring all-reduce passes chunks around the circle so each [[GPU]] sends and receives about twice the data size, not eight times it, and every GPU ends with the full sum. If one GPU runs a little slower than the rest, every other one waits for it at each step, so a single straggler stretches the whole job.

## Where you meet it

You meet collectives in distributed training on GPU clusters and [[TPU]] pods, driven by libraries like NCCL and Gloo. All-reduce, all-gather and broadcast are the standard set, and they run over fast links such as NVLink inside a box and the network between boxes. The pattern pairs with [[sharding]]: the model or the data is split across devices, and a collective puts the pieces back together at each step.

## Related terms

- [[all-reduce]]
- [[sharding]]
- [[gpu]]
- [[kernel launch]]

## Used in

- [69 Sharding and collectives](/runtime/sharding-and-collectives)
- [70 Two backends](/runtime/backends-tpu-and-gpu)
