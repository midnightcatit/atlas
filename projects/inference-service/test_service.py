"""Tests for the inference service starter.

These cover the parts the skeleton already does: input validation, the batched
model interface, the single-request path, and the /health and /predict
endpoints. They will keep passing once you add batching and backpressure.

Guide: /build/inference-service, "What to check".
Run: python3 -m unittest -v   (or: python3 test_service.py)
"""

import json
import threading
import unittest
import urllib.error
import urllib.request

from service import Model, Scheduler, create_server, validate


def sum_model() -> Model:
    return Model("sum", max_batch=32, forward=lambda batch: [sum(row) for row in batch])


class TestValidate(unittest.TestCase):
    def test_well_formed_input(self):
        rows = validate({"inputs": [[1.0, 2.0], [3.0, 4.0]]})
        self.assertEqual(rows, [[1.0, 2.0], [3.0, 4.0]])

    def test_missing_inputs_is_rejected(self):
        with self.assertRaises(ValueError):
            validate({})

    def test_empty_rows_are_rejected(self):
        with self.assertRaises(ValueError):
            validate({"inputs": []})

    def test_non_numeric_value_is_rejected(self):
        with self.assertRaises(ValueError):
            validate({"inputs": [["a"]]})


class TestModelAndScheduler(unittest.TestCase):
    def test_the_model_runs_a_batch(self):
        self.assertEqual(sum_model().forward([[1.0, 2.0], [10.0]]), [3.0, 10.0])

    def test_scheduler_returns_one_result_per_row(self):
        sched = Scheduler(sum_model())
        futures = [sched.submit(row) for row in [[1.0], [2.0, 3.0]]]
        self.assertEqual([f.result() for f in futures], [1.0, 5.0])

    def test_a_model_error_resolves_the_future(self):
        def boom(_batch):
            raise RuntimeError("model failed")

        sched = Scheduler(Model("boom", max_batch=4, forward=boom))
        future = sched.submit([1.0])
        with self.assertRaises(RuntimeError):
            future.result()


class TestGateway(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = create_server(sum_model(), host="127.0.0.1", port=0)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def _url(self, path):
        return f"http://127.0.0.1:{self.port}{path}"

    def _post(self, path, payload):
        data = json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(
            self._url(path), data=data, headers={"content-type": "application/json"}
        )
        return urllib.request.urlopen(request)

    def test_health(self):
        with urllib.request.urlopen(self._url("/health")) as response:
            self.assertEqual(response.status, 200)
            self.assertEqual(json.loads(response.read())["status"], "ok")

    def test_predict_well_formed(self):
        with self._post("/predict", {"inputs": [[1.0, 2.0], [10.0]]}) as response:
            self.assertEqual(response.status, 200)
            self.assertEqual(json.loads(response.read())["outputs"], [3.0, 10.0])

    def test_predict_bad_input_returns_400(self):
        with self.assertRaises(urllib.error.HTTPError) as caught:
            self._post("/predict", {"nope": 1})
        self.assertEqual(caught.exception.code, 400)


if __name__ == "__main__":
    unittest.main()
