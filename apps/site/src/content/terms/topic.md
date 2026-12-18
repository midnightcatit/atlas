---
tier: working
domain: distributed systems
kind: concept
related: [pub/sub, partition, consumer group, message broker]
last_reviewed: 2026-12-18
---

A named channel in a publish-subscribe system. In a log, the topic is split into partitions, and each holds its own ordered messages.

## In plain terms

:::plain[In plain terms]
A topic is a named channel that publishers write to and subscribers read from, so the two sides do not need to know about each other. A publisher sends a message to a topic; any subscriber to that topic gets a copy. In a log-based system such as Kafka a topic is split into partitions, and each partition is an ordered list, so ordering is guaranteed within a partition but not across the whole topic.
:::

## A concrete example

An orders topic receives every order event. It has six partitions, so events for different customers spread across them and can be processed in parallel. One [[consumer group]] reads all six partitions, with each partition handled by one consumer, keeping a partition's events in order. A separate analytics consumer group reads the same topic at its own pace, which is the point: many readers, one stream of events.

## Where you meet it

You meet topics in Kafka, RabbitMQ, Google [[Pub/Sub]], AWS SNS and SQS, and MQTT for devices. A topic's partition count sets its maximum parallelism, and choosing it is a common design decision. The same idea appears as a channel in some systems and a subject in NATS.

## Related terms

- [[pub/sub]]
- [[partition]]
- [[consumer group]]
- [[message broker]]

## Used in

No module or design uses this term yet.
