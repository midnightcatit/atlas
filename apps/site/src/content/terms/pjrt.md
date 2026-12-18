---
tier: working
domain: machine learning
kind: mechanism
platform: PJRT
related: [xla, jit, compiler, accelerator]
last_reviewed: 2026-12-18
---

The uniform device interface a framework calls to reach an accelerator, with a device-specific plugin behind it. It is defined in C so the two sides can be built separately.

## In plain terms

:::plain[In plain terms]
[[PJRT]] is the layer that lets a machine-learning framework such as JAX or TensorFlow reach different accelerators, a [[GPU]] from one vendor or a [[TPU]] from another, through one interface. The framework speaks PJRT; each accelerator ships a plugin that speaks PJRT on the other side. Because the interface is defined in C, the framework and the plugin can be built and shipped separately.
:::

## A concrete example

The same JAX program compiles to a program for an NVIDIA GPU and for a Google TPU with no source change. JAX lowers the model to its internal form, hands it to a PJRT plugin for the target device, and the plugin runs it and returns the result. Swapping the hardware means loading a different plugin, not rewriting the model. A device with no PJRT plugin cannot be used by that framework at all.

## Where you meet it

You meet PJRT underneath JAX, TensorFlow and the parts of PyTorch that use [[XLA]]. The plugins are named for their hardware: the TPU PJRT plugin, the CUDA plugin, and ones from chip vendors. It is not something an ordinary user writes; it shows up in error messages when a device backend is missing, and in build docs for accelerators.

## Related terms

- [[xla]]
- [[jit]]
- [[compiler]]
- [[accelerator]]

## Used in

- [The runtime work](/runtime/the-runtime-work)
- [Buffers and the C API](/runtime/buffers-and-the-c-api)
- [Two backends](/runtime/backends-tpu-and-gpu)
