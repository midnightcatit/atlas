---
title: Build an inference service
last_reviewed: 2026-12-01
references:
  - NVIDIA, Triton Inference Server, "Batcher" and "Model Configuration" documentation
  - Gujarati et al., "Serving DNNs like Clockwork: Performance Predictability from the Bottom Up", OSDI, 2020
  - Google, Site Reliability Engineering, Chapter 21, "Handling Overload", 2017
  - Little, "A Proof for the Queuing Formula: L = λW", Operations Research, 1961
---

You will build a service that puts a small queue in front of a model, collects requests into batches, runs the model on the whole batch at once, and reports the latency of each stage. It has a gateway that validates and routes, a scheduler that decides when to run a batch, and metrics that show where the time went.

It is worth building because batching is the single lever that makes an accelerator busy, and because the queue math behind it is the same math behind every service. You will learn why a bigger batch is faster per item and slower per request, and how to bound the waiting so the latency stays honest.

:::plain[In plain terms]
A model is expensive to start and cheap to run once it is going, so you do not call it once per request. You put requests in a short queue, wait a few milliseconds to collect a group, and run the model on the whole group at once. The waiting makes each request a little slower; the group makes the model much more efficient. The service is the code that balances the two and stops the queue from growing without bound.
:::

## Step 1: Separate the gateway from the worker

Split the service into a gateway that speaks [[HTTP]] and a worker that owns the model. The gateway authenticates, validates, and routes. The worker holds the model and does nothing but run batches. Keeping them apart means the model can restart without dropping connections, and the gateway can scale without loading the model again.

```python
from dataclasses import dataclass
from typing import Callable, Sequence

Batch = Sequence[list[float]]

@dataclass
class Model:
    name: str
    max_batch: int
    forward: Callable[[Batch], list[float]]  # one call, whole batch
```

The `forward` function takes a whole batch and returns one result per row. If your model can only take one row at a time, wrap it so the interface stays batched; the scheduler should never know or care how the model does it.

## Step 2: Build the batching scheduler

The scheduler holds pending requests, each with a future. A background thread wakes when there is work, drains up to `max_batch`, waits up to `max_delay` for more, runs the model once, and resolves every future.

```python
import threading, time
from concurrent.futures import Future

@dataclass
class Pending:
    row: list[float]
    fut: Future

class Scheduler:
    def __init__(self, model: Model, max_delay_ms: float = 5.0, max_queue: int = 1024):
        self.model = model
        self.max_delay = max_delay_ms / 1000.0
        self.max_queue = max_queue
        self.q: list[Pending] = []
        self.lock = threading.Lock()
        self.wake = threading.Condition(self.lock)
        self.closed = False
        threading.Thread(target=self._loop, daemon=True).start()

    def submit(self, row: list[float]) -> Future:
        with self.lock:
            if len(self.q) >= self.max_queue:
                raise OverflowError("queue full")   # backpressure, not a wait
            p = Pending(row, Future())
            self.q.append(p)
            self.wake.notify()
            return p.fut

    def _loop(self) -> None:
        while not self.closed:
            with self.lock:
                while not self.q and not self.closed:
                    self.wake.wait()
                if self.closed:
                    return
                deadline = time.monotonic() + self.max_delay
                # Wait for more work, but never past the delay budget.
                while len(self.q) < self.model.max_batch:
                    remaining = deadline - time.monotonic()
                    if remaining <= 0:
                        break
                    self.wake.wait(timeout=remaining)
                batch = self.q[: self.model.max_batch]
                del self.q[: self.model.max_batch]
            self._run(batch)

    def _run(self, batch: list[Pending]) -> None:
        try:
            results = self.model.forward([p.row for p in batch])
            for p, r in zip(batch, results):
                p.fut.set_result(r)
        except Exception as e:
            for p in batch:
                p.fut.set_exception(e)              # never leave a future hanging
```

The two knobs are the whole design. `max_batch` caps the work per call and the memory it needs. `max_delay` caps how long a request waits for company. Set the delay to zero and every request runs alone; set it large and requests wait for a full batch even when traffic is light.

:::figure[batch-latency]

The tradeoff is a curve. Throughput rises with batch size until the accelerator is saturated. Per-request latency is roughly the wait for the batch plus the time to run it, so it rises with batch size and rises again if the delay is long. The right operating point is the smallest batch that keeps the accelerator busy at your expected load, with the delay set to whatever added latency your users will tolerate.

## Step 3: The gateway and backpressure

The gateway validates the input, calls `submit`, and waits on the future. When the queue is full, it must reject rather than queue forever.

```python
from fastapi import FastAPI, HTTPException
app = FastAPI()
sched = Scheduler(model=load_model())

@app.post("/predict")
def predict(payload: dict):
    rows = validate(payload)                        # shape and range checks
    try:
        futs = [sched.submit(row) for row in rows]
    except OverflowError:
        raise HTTPException(503, "busy, retry shortly")
    return {"outputs": [f.result(timeout=10.0) for f in futs]}
```

Rejecting with `503` is the correct behaviour, not a failure. Google's overload chapter is the reference: a service should keep accepting the traffic it can serve and shed the rest quickly, and a client that sees rejections should slow itself down rather than retry harder. An unbounded queue does not remove overload; it turns it into rising latency and then a crash when memory runs out. Bound the queue and let it push back.

## Step 4: Warm up and keep the model resident

Load the model once at startup, run a few dummy batches through it, and keep it in memory for the life of the process. The first call into an accelerator is slow: it allocates, compiles, and touches memory for the first time. If you let that happen on a user request, the first user pays for everyone. Warm up on boot, before the service reports itself ready.

This is the point of module 25. Handing work to an accelerator has a fixed cost, the [[kernel launch]], and the cost is paid per call, not per item. That fixed cost is exactly why batching wins: one launch over a hundred rows amortizes the setup across all of them. The same reasoning drives the fixed cost of a [[dma]] transfer and the reason a [[gpu]] wants large, uniform work.

## Step 5: Measure the right things

Record three numbers per request: the queue wait, the model time, and the total. They fail differently, and you cannot fix what you cannot separate. Then report [[percentiles]], not the mean, because the mean hides the [[tail latency]] that users actually notice.

:::figure[latency-histogram]

Track the batch size distribution too. If almost every batch is size one, the delay is too short or the load is too low for batching to help. If batches are always full and the queue keeps growing, you need more workers, not a longer delay.

[[Little's law]] ties the numbers together: the average number of requests in the system equals the arrival rate times the average time each spends in it. So if you know your arrival rate and your target latency, you can compute the queue depth you must be able to absorb, and that sets `max_queue` and the number of workers.

## Step 6: Scale out

Run several workers behind a [[load balancer]]. Each worker has its own scheduler and its own queue, so a slow batch on one does not block the others. Keep the workers stateless between requests so any of them can serve any request, and make retries safe by making `predict` idempotent or by tagging each request with an id the client can retry. A shared queue in front of several workers is the alternative, and it is the right choice when requests vary a lot in cost, because it lets a fast worker pick up the next item instead of waiting behind a slow one.

## What to check

- A single request still returns: a batch of one is valid.
- The delay bounds the added latency: a request under light load waits no longer than `max_delay`.
- `max_batch` is respected: submit a hundred rows and assert the model is never called with more than `max_batch`.
- Queue full: fill the queue and assert `submit` raises and the gateway returns `503`.
- No hanging futures: make the model raise and assert every pending future completes with the exception.
- Metrics: the recorded queue wait plus model time equals the recorded total, within measurement noise.
- Backpressure: a load generator that respects `503` keeps the service stable; one that retries immediately does not.

The failure modes worth trying on purpose:

- [[Coordinated omission]] in the load test. A generator that waits for each response before sending the next hides the stalls and reports a tail that is far too optimistic. Drive the load from a fixed schedule, not a fixed number of in-flight requests, or you are measuring the wrong thing.
- An unbounded queue. Remove the `max_queue` check and watch memory climb under overload.
- One slow request blocking a batch. Give one row a huge input and watch the whole batch's latency follow it.
- A model error that leaves futures unresolved, and a gateway that waits forever.

## Where to go next

Read module 25 for why work moves off the CPU onto an accelerator, the fixed cost of a launch, and when batching or an [[fpga]] or a [[smartnic]] is the right move; and module 47 for operating the service, with service level objectives, observability, overload handling, and the incident practice that keeps it up.
