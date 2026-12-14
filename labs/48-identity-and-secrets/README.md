# Lab 48: identity and secrets

The companion code for module 48. A policy evaluator that answers allow or deny for a
role and an action, the way a cloud control plane does on every API call.

The layering, bottom to top:

1. **A statement** with an effect, a set of roles, and a set of actions, with wildcard
   patterns such as `read:*` and `*`.
2. **An evaluator** that starts from deny, records an allow when one matches, and
   returns deny the moment an explicit deny matches.
3. **A default policy**: viewers read, editors read and write, admins do everything
   except delete.
4. **An unknown role or action** that falls through to deny, so the safe default is the
   code path that runs.
5. Tests that pin each role, the explicit deny that overrides a broad allow, and a
   wildcard that matches a family of actions.

The lesson is how little it takes to make "deny unless a rule allows it" the shape of
the whole system. The role is the security boundary, and a too-wide role is the
quietest way to lose.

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
python3 -c "import test_rbac as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
