# Lab 36: version control, builds, and dependencies

The companion code for module 36. It builds the Git object model by hand and then
builds a reproducible artifact.

## Git objects

A Git object is named by the hash of its contents with a small header in front:

- **blob**: `blob <size>` and a null byte, then the bytes.
- **tree**: a sorted list of mode, name, and the raw hash of each entry.
- **commit**: a tree line, one parent line per parent, a blank line, then the
  message. This version is simplified and omits the author and time.

The blob and tree hashes are pinned to real values from Pro Git, so the exercise
is checked against the tool it imitates.

## Reproducible build

`build_artifact` assembles an artifact from named files, sorted by name and
length-framed so two names cannot blur into one. The same inputs give the same
digest no matter what order the files arrive in, and one changed byte gives a
different digest.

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

- The blob hashes match the values in Pro Git.
- The empty blob has the well known empty-tree-family hash.
- The tree hash matches the value for the same content.
- The commit hash is deterministic and sensitive to its message.
- The build digest is order-independent and changes with one byte.
