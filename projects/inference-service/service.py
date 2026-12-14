"""A small inference service: a gateway in front of a model, plus a scheduler.

Guide: /build/inference-service
    Step 1 separates the gateway from the worker (the Model).
    Step 2 builds the batching scheduler.
    Step 3 adds the gateway and backpressure.
    Step 5 measures the queue wait, the model time, and the total.

Done here: the Model interface, input validation, the /health and /predict
endpoints, and a scheduler that runs each row on its own. The guide uses
FastAPI for the gateway; this starter uses http.server from the standard
library so it runs with no packages.

Still to build:
    Step 2: the batching loop. Collect a group, wait up to max_delay for more,
            run the model once for the whole group, and resolve each future.
    Step 3: bound the queue and return 503 when it is full.
    Step 4: warm the model on boot, before the service reports itself ready.
    Step 5: record the queue wait, the model time, and the total, and report
            percentiles rather than the mean.
"""

from __future__ import annotations

import json
from concurrent.futures import Future
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Callable, Sequence

Batch = Sequence[list[float]]


@dataclass
class Model:
    """A model with a batched interface (Step 1).

    `forward` takes a whole batch and returns one result per row. Wrap a
    single-row model so the interface stays batched.
    """

    name: str
    max_batch: int
    forward: Callable[[Batch], list[float]]


def validate(payload: dict) -> list[list[float]]:
    """Check the request shape and return the rows (Step 3).

    Raises ValueError with a message the gateway turns into a 400.
    """
    if not isinstance(payload, dict) or "inputs" not in payload:
        raise ValueError('body must be {"inputs": [[...], ...]}')
    rows = payload["inputs"]
    if not isinstance(rows, list) or not rows:
        raise ValueError("inputs must be a non-empty list of rows")
    cleaned: list[list[float]] = []
    for row in rows:
        if not isinstance(row, list) or not row:
            raise ValueError("each row must be a non-empty list of numbers")
        for value in row:
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                raise ValueError("every value must be a number")
        cleaned.append([float(v) for v in row])
    return cleaned


class Scheduler:
    """Holds the model and runs submitted rows.

    Today every row runs on its own, so the service works end to end before
    the batching is written. The two knobs are `max_batch` (work per call and
    the memory it needs) and `max_delay` (how long a request waits for
    company).

    TODO (Step 2): hold pending requests with a Future each, wait up to
    max_delay for more, drain up to max_batch, and run the model once for the
    whole group. TODO (Step 3): raise OverflowError when the queue is full, so
    the gateway can shed load with a 503 instead of growing without bound.
    """

    def __init__(self, model: Model, max_delay_ms: float = 5.0, max_queue: int = 1024):
        self.model = model
        self.max_delay = max_delay_ms / 1000.0
        self.max_queue = max_queue

    def submit(self, row: list[float]) -> Future:
        fut: Future = Future()
        try:
            fut.set_result(self.model.forward([row])[0])
        except Exception as exc:  # never leave a future hanging
            fut.set_exception(exc)
        return fut


class Handler(BaseHTTPRequestHandler):
    server_version = "InferenceStarter/0.1"

    def log_message(self, *args) -> None:  # keep the test output clean
        pass

    def _send(self, status: int, obj: dict) -> None:
        body = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path == "/health":
            self._send(200, {"status": "ok"})
        else:
            self._send(404, {"error": "not found"})

    def do_POST(self) -> None:
        if self.path != "/predict":
            return self._send(404, {"error": "not found"})
        length = int(self.headers.get("content-length", "0"))
        raw = self.rfile.read(length) if length else b""
        try:
            payload = json.loads(raw.decode("utf-8") or "{}")
        except json.JSONDecodeError:
            return self._send(400, {"error": "invalid json"})
        try:
            rows = validate(payload)
        except ValueError as exc:
            return self._send(400, {"error": str(exc)})
        try:
            futures = [self.server.sched.submit(row) for row in rows]
        except OverflowError:
            return self._send(503, {"error": "busy, retry shortly"})
        outputs = [f.result(timeout=10.0) for f in futures]
        self._send(200, {"outputs": outputs})


def create_server(model: Model, host: str = "127.0.0.1", port: int = 0) -> ThreadingHTTPServer:
    server = ThreadingHTTPServer((host, port), Handler)
    server.model = model
    server.sched = Scheduler(model)
    return server


def main() -> None:
    # Step 4: load the model once and warm it here, before serving.
    model = Model("sum", max_batch=32, forward=lambda batch: [sum(row) for row in batch])
    server = create_server(model, port=8000)
    host, port = server.server_address[0], server.server_address[1]
    print(f"inference-service listening on http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
