---
tier: working
domain: software engineering
kind: structure
related: [reproducible build, dependency, deploy, version control]
last_reviewed: 2026-12-18
---

The output of a build, such as a binary, a package, or a bundle of files, that is shipped or deployed.

## In plain terms

:::plain[In plain terms]
An artifact is the thing a build produces and later ships: a compiled binary, a packaged library, a container image, or a zip of static files. It is the unit that moves from the build system to a server, a registry, or a user's machine. Because the artifact is a finished file, the same one can be copied to every server, so what ran in testing is exactly what runs in production.
:::

## A concrete example

Building a small Go program produces a single static binary of about 12 MB that runs on any Linux machine of the same architecture. Building a Node project produces a tarball, and building a container produces an image whose layers are addressed by a content hash such as `sha256:...`. That hash is the artifact's identity: pull the same hash on two machines and both get byte-for-byte the same image, which is what makes a [[reproducible build]] worth the effort.

## Where you meet it

You meet artifacts in every CI run: the pipeline compiles, stores the result in a registry, and a later step pulls it to deploy. npm, PyPI, and Maven Central are public artifact stores; a company runs a private one. Docker images, Java jars, and a web build's `dist/` folder are all artifacts. Pin them by version or hash so a [[deploy]] carries the exact bytes that passed the tests, not a fresh build.

## Related terms

- [[reproducible build]]
- [[dependency]]
- [[deploy]]
- [[version control]]

## Used in

- [42 Version control, builds, and dependencies](/software/version-control-and-builds)
- [47 Operating a service](/software/operating-a-service)
