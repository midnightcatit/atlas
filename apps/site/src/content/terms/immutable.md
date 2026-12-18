---
tier: working
domain: software engineering
kind: concept
related: [artifact, reproducible build, container, deploy]
last_reviewed: 2026-12-18
---

Unchanging. An immutable artifact or server is replaced rather than edited, so every instance is identical and reproducible.

## In plain terms

:::plain[In plain terms]
Immutable means unchanging. An immutable server or build output is never edited in place; when it needs to change, a new version is built and the old one is replaced. Every running instance is then identical to what the build produced, with no drift from hand edits or half-applied patches. A change is a new object, not a modification of the old one.
:::

## A concrete example

Rather than logging into a server to patch a library, the team rebuilds the image with the new library and replaces the instance. The old image is thrown away and the new one is identical on every machine it lands on, because it was built once and copied. The same idea makes a [[container image]] immutable: the running container never changes, and an update means a new image and a new container, which means an update can be tested and rolled back as one unit.

## Where you meet it

You meet immutability in [[infrastructure as code]], in container images, and in the phrase immutable infrastructure, the practice of never patching a server by hand. It is what makes a [[reproducible build]] meaningful: if the artifacts are replaced, not edited, then two builds from the same sources must match. It also removes a whole class of bugs, since a server that cannot be edited cannot quietly drift away from what the build defined.

## Related terms

- [[artifact]]
- [[reproducible build]]
- [[container]]
- [[deploy]]

## Used in

- [Design a file sync service](/design/file-sync)
- [47 Operating a service](/software/operating-a-service)
