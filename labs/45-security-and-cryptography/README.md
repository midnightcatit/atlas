# Lab 39: security and cryptography

The companion code for module 45. A toy block cipher round, a Merkle-Damgard hash,
and a length-extension attack, so the two claims this module makes, that a hash over
a secret prefix is not a message authentication code, and that HMAC is, are things
you can run.

This is a teaching toy. It is not AES, it is not SHA-256, and it is not secure.

The layering, bottom to top:

1. **A substitution-permutation round.** A nibble substitution, a row shift, a
   column mix, and a round-key XOR over a 16-byte state, the shape of one AES round.
2. **A Merkle-Damgard hash.** An 8-byte block folded into a 4-byte chaining value,
   with the standard one-bit-then-length padding. The digest is the final chaining
   value, which is what makes the attack possible.
3. **A length extension.** Given only a digest and a length, resume from the digest
   as the chaining value and produce a valid digest for the extended message, without
   ever seeing the original. The naive verifier accepts it.
4. **HMAC.** Hash the key in twice, so the chaining state an attacker would resume
   from is inside a hash they cannot compute. The same forgery is rejected.
5. Tests that pin the round output, the digest of a known input, and the attack.

The point of running the forgery beside the HMAC is that the hash did not change and
the framing did. That is the whole lesson of this module in one comparison.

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
python -c "import test_cipher as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
