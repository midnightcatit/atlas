# Lab 27: Ethernet and the physical layer

The companion code for module 33. A frame builder and a CRC checker, so the fields on
the wire and the checksum that guards them are something you ran rather than read.

The layers, in order:

1. **The frame builder.** Lay a preamble, a start frame delimiter, the addresses, the
   type, a padded payload, and a checksum, with every offset and length from the
   standard.
2. **The padding.** Grow a short payload to the 64-byte minimum, the way a real port
   does, so a small frame is not sent short.
3. **The CRC-32.** Compute the reflected CRC Ethernet uses, both to make a checksum
   and to verify one from the fixed residue the standard defines.
4. **The checker.** Reject a bad preamble, a short frame, and a frame whose checksum
   does not match, then read the fields back.
5. Tests that pin the field offsets and lengths, the minimum frame size, and the
   checksum to a known vector.

The point of the two-way check is that a port can either compare a computed checksum
or run the same CRC over the whole frame and look for the residue, and both must agree.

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
python -c "import test_ethernet as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library. Everything here is
pure byte handling, so it needs no hardware and touches no network.
