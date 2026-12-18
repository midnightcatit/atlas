---
title: Evaluation
last_reviewed: 2026-12-02
references:
  - Kohavi, Tang and Xu, Trustworthy Online Controlled Experiments
  - Google, Site Reliability Engineering, on release engineering
  - Zheng et al., Judging LLM-as-a-Judge
---

A model change is easy to make and hard to trust. Evaluation is how you decide whether a change is an improvement, and it is the part most teams do badly, because a good demo is not evidence and a benchmark score is a proxy for the thing you actually care about. This drill-down is the discipline that keeps a model product honest.

:::plain[In plain terms]
Changing a model or a prompt feels like it makes things better, but "feels better" is how you ship a regression. Evaluation is the set of tests and measurements that tell you whether a change is really an improvement: a fixed set of cases you can rerun, and a live experiment on real traffic when you can afford it.
:::

## The job

- **Offline eval.** A fixed set of inputs with expected or preferred outputs, run on every change, so a regression is caught before release.
- **Online eval.** A controlled experiment on live traffic, because offline sets drift from what users actually ask.
- **Guardrails.** Hard checks that block clearly bad outputs, separate from a fuzzy quality score.

## The API

```
POST /eval/run      score a model or prompt against a dataset
GET  /eval/report   per-case results and an aggregate
```

The dataset is the asset. A good eval set is small, curated, and grows from real failures: every production bug becomes a case. A benchmark you cannot rerun tells you nothing today.

## Data and method

- **Cases.** Input, and the property to check: an exact answer, a rubric, or a preference between two outputs.
- **Graders.** Exact match for closed tasks, a rubric or a model-as-judge for open ones, and a human for the cases that matter most. A model judge is fast and cheap and biased, so it is calibrated against humans and used with care.
- **Metrics.** Accuracy, and also the things that matter in production: latency, cost, refusal rate, and the rate of the specific failure you are trying to fix.

## Scaling and the hard part

The hard part is **constructing a trustworthy signal**. Offline scores do not transfer perfectly to live behavior, and a live experiment needs enough traffic and a clean split to detect a small effect. The discipline is to know which question you are asking: an offline set catches regressions and gates releases; a live experiment measures a real improvement. Neither replaces the other.

## Failure modes

- **[[Overfitting]] the eval.** The change is tuned to the test set and does nothing on real traffic. Hold out cases, and refresh the set.
- **A judge that flatters.** A model judge that prefers verbose or confident answers scores the wrong thing. Calibrate it against human labels.
- **Shipping on vibes.** A demo that goes well is not evidence. Gate the release on the eval, the way CI gates a merge.

## Where the time goes

Evaluation is offline and slow, a batch over a dataset, and that is fine. The point is not to make it fast; it is to make it trustworthy enough that a green eval is a reason to release and a red one is a reason to stop. It is module 41's testing discipline, pointed at a model, and it is the difference between a demo and a product.
