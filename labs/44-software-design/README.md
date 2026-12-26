# Lab 34: software design

The companion code for module 44. It shows the same work done two ways, so the
refactor means something because there was something to fix.

1. **Tangled**: one function parses a line, validates it, prices it, and formats
   the output, all together.
2. **Layered**: the same behaviour split into `parse_order`, `decide`, and
   `render`, each with one job, joined by `process_line`.
3. **State machine**: the order lifecycle as legal transitions, so an illegal
   move is refused instead of silently accepted.

## Why it is layered this way

- Each function earns its own test: parsing, pricing, and formatting can be
  checked alone.
- The domain rule (notional and fee) is separate from the text format, so either
  can change without the other.
- The state machine owns the "filled orders cannot be canceled" rule in one place
  instead of leaving every caller to remember it.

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
python -m pytest -q   # if pytest is installed
```

## What the tests pin

- The tangled and layered versions produce the same output for the same input.
- Both reject a malformed line.
- Each layer can be tested alone.
- The state machine walks the legal path and refuses a cancel after a fill.
