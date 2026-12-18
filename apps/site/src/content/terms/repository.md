---
tier: working
domain: software engineering
kind: concept
related: [version control, commit, branch, monorepo]
last_reviewed: 2026-12-18
---

The store of a project history: every commit and the objects they point at, plus the names that point into the history.

## In plain terms

:::plain[In plain terms]
A repository is the place a [[version control]] system keeps a project's whole history. It holds every commit and the files, directories and other objects those commits point at, plus the names, such as branches and tags, that mark points in the history. Cloning a repository copies all of that, so anyone can see any past state and work offline.
:::

## A concrete example

A repository with 5,000 commits stores each one as an object naming its parent commit, so the history forms a chain or a tree. A branch is just a movable label pointing at one commit. Cloning pulls the whole [[object store]], which for a small project is a few megabytes; a large [[monorepo]] can be gigabytes, which is why partial and shallow clones exist.

## Where you meet it

You meet repositories in Git, Mercurial and Subversion, and in the hosting around them: GitHub, GitLab and Bitbucket. A repository can live on a laptop and be pushed to a remote. Package managers use the word too, for the place packages are fetched from, a different sense, such as npm or PyPI.

## Related terms

- [[version control]]
- [[commit]]
- [[branch]]
- [[monorepo]]

## Used in

- [Version control, builds, and dependencies](/software/version-control-and-builds)
