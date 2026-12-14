# inference-service starter

A runnable skeleton for the inference service guide. It puts a small service in
front of a model: a gateway that validates and routes, a scheduler that runs
submitted rows, and the two endpoints you start from.

Guide: /build/inference-service

## What is here

- `service.py`: the `Model` interface, input `validate`, the `Scheduler`, and
  the HTTP gateway with `GET /health` and `POST /predict`. The batching loop
  (Step 2) and the backpressure (Step 3) are clear TODOs.
- `test_service.py`: tests for the parts the skeleton already does.

The guide uses FastAPI for the gateway. This starter uses `http.server` and
`concurrent.futures` from the standard library, so it runs with no packages.
The model interface is batched, `forward(batch) -> list[float]`, exactly as
the guide defines it.

## Run it

Needs Python 3.10 or newer. No packages, no install step.

Run the tests:

    python3 -m unittest -v

or, the same tests without the discovery step:

    python3 test_service.py

Start the service:

    python3 service.py

It listens on http://localhost:8000. Try it:

    curl -s localhost:8000/health
    curl -s -X POST localhost:8000/predict -H 'content-type: application/json' -d '{"inputs": [[1.0, 2.0], [10.0]]}'

The demo model sums each row, so the outputs above are `[3.0, 10.0]`.

## What to build first

The gateway, the validation, and the single-request path work. The batching is
left for you. Work in this order:

1. Step 2: replace the per-row `submit` with the batching scheduler. Hold
   pending requests with a Future each, wait up to `max_delay` for more, drain
   up to `max_batch`, and run the model once for the whole group.
2. Step 3: bound the queue. Raise `OverflowError` when it is full and return
   `503`, so the service sheds load instead of growing without bound.
3. Step 4: warm the model on boot, before the service reports itself ready.
4. Step 5: record the queue wait, the model time, and the total per request,
   and report percentiles rather than the mean.
5. Step 6: run several workers behind a load balancer, each with its own queue.

The guide's "What to check" list is the test plan to grow into, including the
`max_batch` bound, the queue-full `503`, and a model error that leaves no
future hanging.
