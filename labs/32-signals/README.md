# Lab 26: radio and signals

The companion code for module 32. A sampler and an amplitude modulation chain, so
the step from a bit to a wave and back is something you ran rather than read.

The layering, in order:

1. **The sampler.** Read a sine at a chosen rate and return the values, so a
   continuous wave becomes a list of numbers.
2. **The modulator.** Move a message onto a carrier by scaling its amplitude, the
   plainest form of changing one knob of the wave.
3. **The demodulator.** Recover the message by mixing the signal back down with the
   carrier and averaging off the doubled term.
4. **The constellation count.** How many bits one symbol carries for a constellation
   of a given order, which is the log base two of the order.
5. Tests that pin the samples to the math at known phases, the modulated envelope to
   the expected shape, and the recovered message to within a tolerance.

The point of coherent detection here is that it is the receiver's half of the same
physics the transmitter used, run backwards, and the tests show the round trip
closing.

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
python -c "import test_signals as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library. Everything here
is pure math, so it needs no hardware and touches no radio.
