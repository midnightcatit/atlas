# Lab 29: Bluetooth and BLE

The companion code for module 35. A BLE connection interval model, so the schedule the
module describes is something you ran and measured.

The pieces, in order:

1. **The packet time.** One packet's air time from its payload and the physical layer
   rate, with the fixed per-packet overhead counted.
2. **The packets per event.** How many poll-and-reply exchanges fit in one connection
   event, given the interval.
3. **The goodput.** Packets, payload, and interval turned into kilobits per second.
4. **The latency.** The wait for one exchange, from the interval and the slave latency.
5. **The bounds.** A check that an interval is in range and on the step, so an illegal
   value is rejected rather than silently used.
6. Tests that pin the packet time to the arithmetic, the goodput to rise with a faster
   physical layer, the latency to one interval, and an out-of-range value to a
   rejection.

The point of modelling both ends is that the same interval that lowers the latency
raises the wakeup rate, and the lab makes the trade a number you can read off.

## Run it

Rust:

```bash
cd rust
cargo test
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_ble as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library. Everything here is
pure arithmetic, so it needs no radio.
