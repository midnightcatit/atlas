# Lab 40: web, APIs, and protocols

The companion code for module 40. A tiny HTTP server and a REST client, so the
request and response cycle, the status codes, and the idempotency of the methods are
things you can run rather than take on faith.

The layering, bottom to top:

1. **A request parser** that reads the method, path, and headers off the wire.
2. **A response builder** that writes a status line, headers, and a body.
3. **A resource router** over an in-memory store: list, read, create, update, and
   delete, with 200, 201, 204, 404, and 405 where each belongs.
4. **A client** that sends a request through the server and parses the reply, so the
   cycle is end to end without a socket.
5. Tests that pin a create to 201 with a Location, a missing resource to 404, a wrong
   method to 405, and show that PUT twice leaves one item while POST twice leaves two.

The point of PUT beside POST is that the protocol's promise, not the handler's name,
is what a client relies on when it retries after a timeout. That is the idempotency
distinction made concrete.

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
python -c "import test_http as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
