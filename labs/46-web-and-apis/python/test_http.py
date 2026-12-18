"""Pin the status codes and the store to known outcomes, so the claim that PUT is
idempotent while POST is not, and that a missing resource is a 404, are checked."""

from http_lab import App, parse_request, parse_status, round_trip, serialize_response


def test_get_collection_starts_empty():
    app = App()
    resp = round_trip(app, 'GET', '/items')
    assert resp.status == 200
    assert resp.body == '{"items": []}'


def test_create_returns_201_with_a_location():
    app = App()
    resp = round_trip(app, 'POST', '/items', 'milk')
    assert resp.status == 201
    assert resp.headers['Location'] == '/items/1'
    follow = round_trip(app, 'GET', '/items/1')
    assert follow.status == 200
    assert follow.body == '{"id": 1, "name": "milk"}'


def test_missing_resources_are_404():
    app = App()
    assert round_trip(app, 'GET', '/items/9').status == 404
    assert round_trip(app, 'GET', '/nope').status == 404
    assert round_trip(app, 'GET', '/items/abc').status == 404


def test_wrong_method_is_405():
    app = App()
    round_trip(app, 'POST', '/items', 'milk')
    assert round_trip(app, 'POST', '/items/1').status == 405
    assert round_trip(app, 'DELETE', '/items').status == 405


def test_put_is_idempotent():
    app = App()
    round_trip(app, 'POST', '/items', 'milk')
    first = round_trip(app, 'PUT', '/items/1', 'oat milk')
    second = round_trip(app, 'PUT', '/items/1', 'oat milk')
    assert first.status == 200 and second.status == 200
    assert len(app.items) == 1
    assert app.items == ['oat milk']


def test_post_is_not_idempotent():
    app = App()
    round_trip(app, 'POST', '/items', 'milk')
    round_trip(app, 'POST', '/items', 'milk')
    assert len(app.items) == 2


def test_delete_then_get_is_404():
    app = App()
    round_trip(app, 'POST', '/items', 'milk')
    assert round_trip(app, 'DELETE', '/items/1').status == 204
    assert round_trip(app, 'GET', '/items/1').status == 404


def test_the_teapot_route():
    app = App()
    assert round_trip(app, 'GET', '/teapot').status == 418


def test_request_parsing_reads_the_start_line_and_headers():
    raw = 'GET /items/2 HTTP/1.1\r\nHost: localhost\r\nAccept: application/json\r\n\r\n'
    req = parse_request(raw)
    assert req.method == 'GET'
    assert req.path == '/items/2'
    assert req.headers['Accept'] == 'application/json'


def test_a_response_serializes_and_parses_back():
    app = App()
    resp = round_trip(app, 'GET', '/items')
    raw = serialize_response(resp)
    assert raw.startswith('HTTP/1.1 200 OK')
    assert parse_status(raw) == 200
