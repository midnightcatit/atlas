---
tier: working
domain: software engineering
kind: concept
related: [abstraction, interface, cohesion, coupling]
last_reviewed: 2026-12-18
---

A unit of code that does one job behind a clear interface, so the rest of the program talks to it without knowing how it works inside.

## In plain terms

:::plain[In plain terms]
A module is a unit of code that does one job behind a clear interface. The rest of the program talks to it through that interface and does not need to know how the insides work, so the insides can change without touching anything else. A good module hides its details and leans on as few other modules as it can, which keeps changes local when they come.
:::

## A concrete example

A payment module exposes `charge(amount)` and `refund(id)` and hides which payment provider it uses. Callers write `charge(20)` and never see the provider's name, so swapping providers is a change inside one file. The two measures that describe a good module are cohesion, how well its parts belong together, and coupling, how many other modules it depends on. A module that does one thing and depends on little is easy to reuse and easy to test.

## Where you meet it

You meet modules under many names: a file, a package, a namespace, a class with one responsibility. Every language has a way to group code and to control what is visible from outside it, and the whole point of that control is to make the boundary real. A design, at bottom, is a set of modules plus the [[interface|interfaces]] between them, and most of the work of keeping a large codebase healthy happens at those boundaries.

## Related terms

- [[abstraction]]
- [[interface]]
- [[cohesion]]
- [[coupling]]

## Used in

- [40 Software design](/software/software-design)
