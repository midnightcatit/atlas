# Lab 47: messaging and streaming

The companion code for module 47. An at-least-once queue with an idempotent consumer,
so the duplicate that the delivery guarantee permits is one you can produce, watch,
and defuse.

The layering, bottom to top:

1. **A bounded broker** that refuses a produce when full, which is backpressure made
   concrete, with a retry limit and a dead-letter path.
2. **A worker** that acknowledges only after it has processed a message, so a lost
   acknowledgement causes a redelivery.
3. **An idempotency key** and a set of applied keys, so a redelivery is recognised and
   the effect is applied once.
4. **An append-only log** with per-consumer offsets, so a second consumer can replay
   the same messages, the streaming side of the same idea.
5. Tests that pin the delivered count above the produced count under a lost
   acknowledgement, the applied count to exactly the produced count once the consumer
   is idempotent, the dead-letter path to one message, and the two log offsets.

The point is that the duplicate is not the broker's fault and cannot be fixed there.
At-least-once is what a network gives you; once is what an idempotent consumer gives
back.

## Run it

Rust:

```bash
cd rust
cargo test
```

Python:

```bash
cd python
python3 demo.py
python3 -m pytest -q          # if pytest is installed
python3 -c "import test_broker as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
