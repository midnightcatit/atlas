---
title: Failover and disaster recovery
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Google, "Site Reliability Engineering", O'Reilly, 2016
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 1
---

Failover moves the work to a standby when the primary fails; [[disaster recovery]] is the plan for losing a whole site. Both come down to two numbers: how much data you may lose ([[RPO]]) and how long you may be down ([[RTO]]).

:::hurry[In a hurry]
Failover moves the work to a standby when the primary fails, and disaster recovery is the plan for losing a whole site. The plan is defined by two numbers the business can state: RPO, how much data may be lost, and RTO, how long the product may be down. A hotter standby replicates continuously and is ready in seconds, which lowers both numbers and costs more; a warm standby replicates less often, takes minutes, and loses more, so the tier is a budget decision as much as a technical one. The failure that bites is a plan that has never been rehearsed, which fails on a forgotten credential or DNS record the first time it is needed, so rehearsing it on a schedule and timing it is part of the pattern. The other failure is [[split brain]]: a partition can fail the health check while the old primary still accepts writes, so promoting on the check alone makes two writers. A lease, a generation number, or a [[fencing token]] has to stop the old primary from serving.
:::

:::plain[In plain terms]
In plain terms, [[failover]] hands the work to a standby when the primary fails, and [[rpo]] and [[rto]] say how much data and time that costs.
:::

## Requirements

- Hand the work to a standby when the primary fails.
- Define how much data loss and downtime are acceptable.
- Recover without two nodes both serving.

## Core entities

- **RPO:** the recovery point objective, how much data you may lose.
- **RTO:** the recovery time objective, how long you may be down.
- **Hot standby:** a running copy ready to take over.
- **[[Split brain]]:** two nodes both believing they are primary.

## High-level design


:::beginner[Like I'm new]
Failover is how a system keeps running when its main machine fails: a standby takes over. Disaster recovery is the wider plan for losing an entire location. Both come down to two questions a business has to answer in plain numbers: how much data are we willing to lose, and how long are we willing to be down.

Those two answers set the cost. A standby that is kept fully up to date can take over in seconds and lose almost nothing, but it costs almost as much as the main machine, since it runs all the time. A cheaper standby is updated less often, takes minutes to take over, and loses more recent data. So the choice is a budget decision, not just a technical one.

The trap is a plan that exists on paper and is never tried. When the real failure comes, it usually breaks on a small forgotten step, a password or a network setting nobody updated, so the plan has to be practised on a schedule and timed. There is also a sharp edge when the old main machine comes back: it may still think it is in charge and accept changes, so two machines write at once and their data splits apart. A guard, a lease or a rising number the old machine cannot satisfy, has to stop it from serving. Think of a shop with a backup manager: you want the handover quick and tested, and you want the old manager to stop giving orders when they return. The one idea to carry: state the two numbers, practise the switch, and fence off the old leader.
:::
A hot standby replicates continuously and takes over in seconds, at higher cost. A warm standby replicates less often and takes minutes. The choice sets the RPO and RTO: a hotter standby lowers both and costs more.

Health checks and a promotion step move traffic to the standby when the primary fails.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

A plan written down and never rehearsed is the trap: the first real failover fails on a step nobody tested, usually a forgotten credential or DNS record. Rehearse it, on a schedule, and time it.

Fence the primary before you promote the standby. A network partition can fail the health check while the primary still accepts writes, so promoting on the check alone can create two writers. Fencing, a lease, or a generation number must stop the old primary from serving, or the data diverges.

## Check yourself

:::check[Why fence the primary before promoting the standby?]
A network partition can fail the health check while the primary still accepts writes, so promoting on the check alone creates two writers. Fencing, a lease, or a generation number stops the old primary from serving, and the plan is rehearsed on a schedule.
:::

:::quiz[What does fencing prevent during a failover?]
+ Two writers, when a partitioned old primary still accepts writes while a new one is promoted
- The standby from starting
- The health check from running
! A partition can fail the health check while the old primary still writes, so fencing, a lease, or a generation number stops it before the standby is promoted.
:::
