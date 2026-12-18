---
tier: working
domain: software engineering
kind: mechanism
related: [rebase, version control, commit, branch]
last_reviewed: 2026-12-18
---

Joining two lines of work by creating a commit with two parents, so both histories become one.

## In plain terms

:::plain[In plain terms]
A merge joins two lines of work by making a commit with two parents, so both histories become one. Git replays one branch's changes alongside the other, and where both changed the same lines it stops and asks you to resolve the clash by hand. The result is a single history that contains what both branches did, with a record that they came together.
:::

## A concrete example

Two branches both edited the same config file. Merging one into the other combines the changes, and for the lines both touched Git marks the file with conflict markers showing each side. You pick the right lines, delete the markers, and commit, and the merge commit now has two parents. When one branch is simply ahead of the other with no divergence, Git can fast-forward instead, moving the pointer without creating a merge commit at all.

## Where you meet it

You meet merges in every [[version control]] workflow, most visibly when a pull request is accepted and its branch is joined into the main line. The alternative is a [[rebase]], which rewrites your commits on top of the other branch for a straighter history, at the cost of changing their identity. Either way the goal is the same, to bring two lines of work back into one without losing what either did.

## Related terms

- [[rebase]]
- [[version control]]
- [[commit]]
- [[branch]]

## Used in

- [42 Version control, builds, and dependencies](/software/version-control-and-builds)
