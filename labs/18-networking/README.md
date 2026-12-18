# Lab 12: networking, from wires to sockets

The companion code for module 18. A UDP and a TCP echo over loopback, and a frame
builder and parser, so the socket API and the encapsulation the module draws are
both something you ran.

The layering, bottom to top:

1. **The wire format.** A frame builder that lays an Ethernet, IPv4, and UDP header
   over a payload, and a parser that reads the fields back and checks every length.
2. **UDP echo.** One datagram out, the same bytes back, with no setup.
3. **TCP echo.** A connection first, then the same send and receive, so the extra
   work TCP does shows up as the handshake before the data.
4. **A round-trip measurement.** Each echo timed, so the loopback cost is a number.
5. Tests that pin the echo to return exactly what was sent, and the frame headers to
   the protocol offsets and the length arithmetic.

The point of echoing the same payload over both transports is that the API is almost
the same and the guarantees are not. UDP gives you the datagram and nothing else;
TCP gives you order and reliability and charges a connection for them.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/netlab
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_netlab as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library. The echoes bind
to an ephemeral port on 127.0.0.1, so they need no privileges and touch no real
network.
