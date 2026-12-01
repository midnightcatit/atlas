"""Lab 40: a tiny HTTP server and a REST client.

A request is a method, a path, headers, and a body. The server parses that, routes
it to an in-memory store of items, and answers with a status code, headers, and a
body. The client sends the request through the server and reads the reply. Nothing
here is a real socket; the point is the request and response cycle and the meaning of
each status code, which are easier to check when they are plain function calls.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field

REASONS = {
    200: 'OK',
    201: 'Created',
    204: 'No Content',
    400: 'Bad Request',
    404: 'Not Found',
    405: 'Method Not Allowed',
    418: "I'm a teapot",
}


@dataclass
class Request:
    method: str
    path: str
    headers: dict[str, str] = field(default_factory=dict)
    body: str = ''


@dataclass
class Response:
    status: int
    reason: str
    headers: dict[str, str] = field(default_factory=dict)
    body: str = ''


def parse_request(raw: str) -> Request:
    """Read the start line and the headers of an HTTP/1.1 request."""
    if '\r\n\r\n' in raw:
        head, body = raw.split('\r\n\r\n', 1)
    else:
        head, body = raw, ''
    lines = head.split('\r\n')
    method, path, _version = lines[0].split(' ')
    headers: dict[str, str] = {}
    for line in lines[1:]:
        if not line:
            continue
        name, _, value = line.partition(':')
        headers[name.strip()] = value.strip()
    return Request(method, path, headers, body)


def serialize_response(resp: Response) -> str:
    """Write a response as an HTTP/1.1 message."""
    lines = [f'HTTP/1.1 {resp.status} {resp.reason}']
    for name, value in resp.headers.items():
        lines.append(f'{name}: {value}')
    return '\r\n'.join(lines) + '\r\n\r\n' + resp.body


def parse_status(raw: str) -> int:
    """Read the status code back out of a serialized response."""
    return int(raw.split(' ', 2)[1])


class App:
    """A resource router over an in-memory list of items."""

    def __init__(self) -> None:
        self.items: list[str] = []

    def _not_found(self) -> Response:
        return Response(404, REASONS[404])

    def _method_not_allowed(self) -> Response:
        return Response(405, REASONS[405])

    def _json(self, status: int, payload: object, extra: dict[str, str] | None = None) -> Response:
        headers = {'Content-Type': 'application/json'}
        if extra:
            headers.update(extra)
        return Response(status, REASONS[status], headers, json.dumps(payload))

    def handle(self, req: Request) -> Response:
        if req.path == '/teapot':
            return Response(418, REASONS[418])

        parts = [p for p in req.path.split('/') if p]
        if not parts or parts[0] != 'items':
            return self._not_found()

        if len(parts) == 1:
            if req.method == 'GET':
                return self._json(200, {'items': self.items})
            if req.method == 'POST':
                self.items.append(req.body)
                idx = len(self.items)
                return self._json(201, {'id': idx, 'name': req.body}, {'Location': f'/items/{idx}'})
            return self._method_not_allowed()

        try:
            idx = int(parts[1])
        except ValueError:
            return self._not_found()
        if idx < 1 or idx > len(self.items):
            return self._not_found()

        if req.method == 'GET':
            return self._json(200, {'id': idx, 'name': self.items[idx - 1]})
        if req.method == 'PUT':
            self.items[idx - 1] = req.body
            return self._json(200, {'id': idx, 'name': self.items[idx - 1]})
        if req.method == 'DELETE':
            self.items.pop(idx - 1)
            return Response(204, REASONS[204])
        return self._method_not_allowed()


def round_trip(app: App, method: str, path: str, body: str = '') -> Response:
    """Send a request through the server and return the reply."""
    raw = (
        f'{method} {path} HTTP/1.1\r\n'
        f'Host: localhost\r\n'
        f'Content-Length: {len(body)}\r\n\r\n{body}'
    )
    request = parse_request(raw)
    return app.handle(request)
