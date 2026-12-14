"""Lab 47: an at-least-once queue with an idempotent consumer.

A queue that acknowledges after the consumer has processed a message can deliver the
same message twice, because the acknowledgement can be lost on the way back. The
guarantee is at-least-once, and the fix is on the consumer side: an idempotency key
stored with the effect, so a redelivery is recognised and changes nothing. This
module models a bounded broker with a retry limit and a dead-letter path, a worker
that acknowledges only after processing, and an append-only log with per-consumer
offsets for the streaming side.
"""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass, field


@dataclass
class Message:
    key: str
    payload: str
    deliveries: int = 0


@dataclass
class Broker:
    """A bounded queue with a retry limit and a dead-letter path."""

    capacity: int
    max_retries: int = 3
    queue: deque[Message] = field(default_factory=deque)
    dlq: list[Message] = field(default_factory=list)
    produced: int = 0

    def produce(self, m: Message) -> bool:
        """Return False when the queue is full, which is the backpressure signal."""
        if len(self.queue) >= self.capacity:
            return False
        self.queue.append(m)
        self.produced += 1
        return True

    def take(self) -> Message | None:
        return self.queue.popleft() if self.queue else None

    def ack(self, m: Message) -> None:
        """The message is gone once taken and acknowledged."""

    def nack(self, m: Message) -> None:
        """Redeliver, or move to the dead-letter queue past the retry limit."""
        if m.deliveries >= self.max_retries:
            self.dlq.append(m)
        else:
            self.queue.append(m)


@dataclass
class Worker:
    """A consumer that acknowledges only after processing."""

    idempotent: bool = False
    seen: set[str] = field(default_factory=set)
    applied: int = 0
    duplicates: int = 0
    delivered: int = 0

    def deliver_all(
        self, broker: Broker, ack_lost: bool = False, fail: set[str] | None = None
    ) -> None:
        """Drain the queue, losing the first acknowledgement of each message when asked.

        `fail` names keys whose handler always fails, to exercise the dead-letter path.
        """
        fail = fail or set()
        while True:
            m = broker.take()
            if m is None:
                break
            m.deliveries += 1
            self.delivered += 1
            if m.key in fail:
                broker.nack(m)
                continue
            if self.idempotent and m.key in self.seen:
                self.duplicates += 1
            else:
                self.seen.add(m.key)
                self.applied += 1
            if ack_lost and m.deliveries == 1:
                broker.nack(m)
            else:
                broker.ack(m)


@dataclass
class Stream:
    """An append-only log with per-consumer offsets."""

    log: list[Message] = field(default_factory=list)

    def append(self, m: Message) -> None:
        self.log.append(m)

    def read(self, offset: int, count: int = 1) -> tuple[list[Message], int]:
        """Read up to `count` from `offset`, returning the chunk and the next offset."""
        start = min(offset, len(self.log))
        chunk = self.log[start : start + count]
        return chunk, start + len(chunk)
