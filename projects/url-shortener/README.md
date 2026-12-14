# url-shortener starter

A runnable skeleton for the URL shortener guide. It maps a short code to a
long URL over HTTP: create a link, redirect a click, return 404 for a code
that does not exist.

Guide: /build/url-shortener

## What is here

- `shortener.js`: the core, with no I/O, so it is easy to test. Base 62
  encoding, a random code, URL validation, and an in-memory link store.
- `server.js`: the HTTP layer. `GET /health`, `POST /links`, and `GET /{code}`.
- `test.js`: tests for the parts the skeleton already does.

The guide's snippets are TypeScript. This starter is plain JavaScript on Node
so it runs with no build step and no dependencies. Node has an HTTP server and
a crypto RNG in its standard library.

The data model matches the guide's `links` table: a `code` primary key, a
`url`, a `created_at` time, and an `owner_id`. The skeleton keeps links in a
`Map`. Your first job is to back it with SQLite or Postgres and let the unique
constraint on `code` handle collisions.

## Run it

Needs Node 18 or newer. No packages, no install step.

Start the server:

    node server.js

It listens on http://localhost:8787. Try it:

    curl -s -X POST localhost:8787/links -H 'content-type: application/json' -d '{"url":"https://example.com/a/very/long/path"}'
    curl -s localhost:8787/health

Run the tests:

    node test.js

## What to build first

The caches and the limits are left out on purpose. Work in this order:

1. Step 2: the collision retry. Generate a code, try to insert it, and on a
   unique violation generate again. Add the base 62 round trip.
2. Step 3: harden `validateUrl` against an open redirect such as
   `//evil.example`, and keep the `302` redirect.
3. Step 4: a cache in front of the read path, with negative caching and a
   little jitter on the TTL.
4. Step 5: a token bucket rate limit, run atomically, that fails open.
5. Step 6: run more than one server behind a load balancer and let the
   database arbitrate code uniqueness.

The guide's "What to check" list is the test plan to grow into.
