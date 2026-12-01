"""Walk a small REST cycle: list, create, read, update, delete, and the errors, with
the status code printed at each step."""

from http_lab import App, parse_status, round_trip, serialize_response


def show(label: str, resp) -> None:
    print(f'{label:38} -> {resp.status} {resp.reason}')


def main() -> None:
    app = App()

    print('a REST cycle against the tiny server')
    show('GET /items (empty)', round_trip(app, 'GET', '/items'))

    created = round_trip(app, 'POST', '/items', 'milk')
    show('POST /items', created)
    print(f'   Location: {created.headers.get("Location")}')

    show('GET /items/1', round_trip(app, 'GET', '/items/1'))
    show('GET /items/9 (missing)', round_trip(app, 'GET', '/items/9'))
    show('POST /items/1 (wrong method)', round_trip(app, 'POST', '/items/1'))

    print('\nPUT twice, then POST twice')
    round_trip(app, 'PUT', '/items/1', 'oat milk')
    round_trip(app, 'PUT', '/items/1', 'oat milk')
    print(f'   items after two PUTs: {app.items} (idempotent, still one)')
    round_trip(app, 'POST', '/items', 'bread')
    round_trip(app, 'POST', '/items', 'bread')
    print(f'   items after two POSTs: {app.items} (not idempotent, now three)')

    show('GET /items (now)', round_trip(app, 'GET', '/items'))
    last = len(app.items)
    show(f'DELETE /items/{last}', round_trip(app, 'DELETE', f'/items/{last}'))
    show(f'GET /items/{last} (gone)', round_trip(app, 'GET', f'/items/{last}'))

    print('\na serialized response looks like this:')
    print(serialize_response(round_trip(app, 'GET', '/items/1')) if app.items else '')
    print(f'   parsed status: {parse_status(serialize_response(round_trip(app, "GET", "/items")))}')


if __name__ == '__main__':
    main()
