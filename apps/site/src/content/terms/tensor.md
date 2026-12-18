---
tier: working
domain: machine learning
related: [graph, buffer, jit, floating point]
last_reviewed: 2026-12-18
---

A multi-dimensional array of numbers, the unit of data in machine learning math. A scalar, a vector, and a matrix are all tensors.

## In plain terms

:::plain[In plain terms]
A tensor is an array of numbers with a chosen number of dimensions. A single number is a tensor with no dimensions, a list of numbers is a one-dimensional tensor, a grid of numbers is two-dimensional, and so on. Machine-learning math is written as operations on tensors: add two of them, multiply them, or push them through a layer, element by element or as matrix products.
:::

## A concrete example

A batch of 32 images, each 224 by 224 pixels with 3 colour channels, is a tensor of shape 32 by 224 by 224 by 3, about 4.8 million numbers. A layer's weights might be a tensor of shape 256 by 784. A forward pass multiplies them into a new tensor, and a training step computes a gradient with the same shape as each weight, which is why memory use grows with both the model and the batch size.

## Where you meet it

You meet tensors in every machine-learning framework: PyTorch, TensorFlow, JAX, and NumPy's arrays, which are the same idea. They run on hardware built for tensor math, and a [[GPU]] or [[TPU]] is chosen because it does many tensor operations at once. A tensor core in an NVIDIA GPU is a unit that multiplies small matrices in one step.

## Related terms

- [[graph]]
- [[buffer]]
- [[jit]]
- [[floating point]]

## Used in

- [The compiler and the runtime](/runtime/compiler-and-runtime)
- [XLA and HLO](/runtime/xla-and-hlo)
