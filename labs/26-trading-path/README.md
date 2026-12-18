# Lab 20: the trading path

The companion code for module 26. A feed-handler pipeline that decodes a small
binary market-data stream, sequences it, maintains an order book, and reports the
time spent in each stage.

The layering, bottom to top:

1. **A wire format.** A length-prefixed binary message: a sequence number, a
   type, an order id, a price, and a size. The decoder reads it in one pass with
   no allocation.
2. **A sequencer.** Tracks the last sequence seen, flags a gap as a gap, and
   drops a duplicate, so a lost packet is detected rather than silently missed.
3. **An order book.** Applies add, execute, and cancel messages, so the decoded
   stream becomes a picture of the market.
4. **A pipeline.** Runs decode, sequence, and update as stages, timing each with
   an injectable clock, so per-stage latency is measured and not assumed.
5. Tests that pin a known byte stream to an exact decoded book, and confirm a
   deliberate sequence gap is detected and not applied.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/trading_path
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_feed as t; [getattr(t, n)() for n in sorted(dir(t)) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
