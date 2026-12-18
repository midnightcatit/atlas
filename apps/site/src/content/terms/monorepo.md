---
tier: working
domain: software engineering
kind: concept
related: [version control, dependency, reproducible build, continuous integration]
last_reviewed: 2026-12-18
---

One repository holding many projects, so a change can touch several at once and land as one commit.

## In plain terms

:::plain[In plain terms]
A [[monorepo]] puts many projects in one repository. A change that touches a library and the three services that use it can be made and reviewed together, in one commit, instead of across separate repos with their own release cycles. The trade is tooling: builds, tests and dependency graphs have to cope with the whole tree at once.
:::

## A concrete example

A company keeps its API, its website, and its shared library in one repo. A single commit updates the library and every caller at the same time, so they never drift apart by version number. The cost shows when a full build compiles everything; tools like [[Bazel]], Nx and Turborepo exist to build only what a change actually touches, and to cache the parts that did not move. Get that wrong and a five-minute change waits an hour for the build.

## Where you meet it

You meet monorepos at large firms, where a single giant repository holds thousands of projects, and at small ones that prefer one place for everything. The older pattern is many small repositories tied together by published version numbers, which keeps each build small but lets the pieces drift. Either way, the work is the same: knowing what a change affects, which is what the build tool and the dependency graph are for.

## Related terms

- [[version control]]
- [[dependency]]
- [[reproducible build]]
- [[continuous integration]]

## Used in

- [42 Version control, builds, and dependencies](/software/version-control-and-builds)
- [74 The stack: build and version control](/runtime/the-stack-build-and-version-control)
