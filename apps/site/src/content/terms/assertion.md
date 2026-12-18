---
tier: working
domain: software engineering
kind: concept
related: [unit test, regression test, test double, fuzzer]
last_reviewed: 2026-12-18
---

A statement in a test that must be true, which fails loudly when it is not.

## In plain terms

:::plain[In plain terms]
An assertion is a claim a test makes about the code, written so the machine can check it. You state what should be true, "adding two and two gives four", and if reality disagrees the test stops and says so. The claim turns an opinion about correctness into something a build server can judge on its own, with no one reading the output by eye.
:::

## A concrete example

A test for a `divide` function asserts that `divide(10, 2)` equals 5 and that `divide(1, 0)` raises an error. In `pytest` that is `assert divide(10, 2) == 5`; in Go it is `if got := Divide(10, 2); got != 5 { t.Errorf(...) }`. A failing assertion names the file and line, so a broken change is found in seconds. The same idea appears inside programs, where `assert(x != nil)` states an invariant the author believes must hold.

## Where you meet it

You meet assertions in every test framework: JUnit, pytest, RSpec, and Go's testing package. They are the core of a [[unit test]] and the check inside a [[regression test]] that pins a bug so it cannot return. Property and [[fuzzer|fuzz]] tests assert an invariant over thousands of generated inputs instead of one, and a [[test double]] makes the surrounding pieces predictable so the assertion tests only the code in question.

## Related terms

- [[unit test]]
- [[regression test]]
- [[test double]]
- [[fuzzer]]

## Used in

- [41 Testing and correctness](/software/testing-and-correctness)
- [42 Version control, builds, and dependencies](/software/version-control-and-builds)
