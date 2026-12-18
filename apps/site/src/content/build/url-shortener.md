---
title: Build a URL shortener
last_reviewed: 2026-12-01
references:
  - Fielding, Nottingham and Reschke, RFC 9110, HTTP Semantics, IETF, 2022
  - Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Stripe Engineering, "Scaling your API with rate limiters", 2017
  - DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP, 2007
---

You will build a small web service with three moving parts: a database that maps a short code to a long URL, a [[cache]] that keeps the hot codes out of the database, and a [[rate limiter]] that stops one client from taking the service down. It is the smallest system that still has a real request path, a real write path, and a real failure mode, and it is the same shape as most of the products you will ever work on.

It is worth building because the code is easy and the engineering is not. Generating a code is ten lines. Keeping those codes unique across several servers, keeping the redirect fast under load, and deciding what a browser is allowed to remember are the parts that teach you something.

:::plain[In plain terms]
A URL shortener is a lookup table with a front door. You send it a long link and get a short code back. When someone opens the short link, the server looks the code up and sends the browser on to the long link. The table is the easy part. The work is what happens when the table is slow, when two requests want the same code, and when one client hammers the door.
:::

## Step 1: Pin down the API and the schema

Decide the contract before writing code, because it fixes the data model.

- `POST /links` with a JSON body `{ "url": "https://example.com/a/very/long/path" }` returns `{ "code": "aZ3k9Qx", "short_url": "https://sho.rt/aZ3k9Qx" }`.
- `GET /{code}` looks the code up and returns a redirect to the stored URL.
- `GET /{code}` for an unknown code returns `404`.

One table is enough to start:

```sql
CREATE TABLE links (
  code       TEXT PRIMARY KEY,
  url        TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  owner_id   TEXT
);
CREATE INDEX links_owner ON links (owner_id, created_at);
```

The `code` [[primary key]] is the whole point: the database enforces uniqueness for you, so two servers racing to insert the same code cannot both win. The `owner_id` index is there for the listing endpoint you will add later, and it is a reminder that the table will be read two ways.

Decide the redirect status now. A `301 Moved Permanently` tells the browser and any cache to remember the target forever, so the next click never reaches you. That is fast, and it costs you click statistics and the ability to change where the code points. A `302 Found` or `307 Temporary Redirect` keeps every click going through your server. Start with `302` so you can measure, and switch to `301` only when you no longer need the measurement. RFC 9110 defines both, and the difference is the caching rule, not the mechanics.

## Step 2: Generate a code

There are two honest ways, and the choice decides how the service scales.

The first is a counter. Keep a monotonic number, and encode it in base 62 (digits `0-9`, then `a-z`, then `A-Z`). The encoding is a short loop:

```ts
const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function base62(n: number): string {
  if (n === 0) return ALPHABET[0];
  let out = '';
  while (n > 0) {
    out = ALPHABET[n % 62] + out;
    n = Math.floor(n / 62);
  }
  return out;
}
```

A counter never collides and produces the shortest possible codes, but it leaks how many links exist, it lets anyone walk the space (`a`, `b`, `c`), and a single counter across several servers needs coordination, which is the thing you were trying to avoid.

The second is a random code. Pick seven characters from the alphabet. That is 62 to the seventh power, about 3.5 trillion codes, so collisions are rare but not impossible: by the birthday bound you should expect the first collision after roughly the square root of that, in the low millions of links. Do not compute the square root to pick the length. Do the simple thing: generate, try to insert, and on a unique-violation generate again.

```ts
import { randomInt } from 'node:crypto';

function randomCode(len = 7): string {
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[randomInt(62)];
  return out;
}

async function createLink(db: Db, url: string): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    try {
      await db.run(
        'INSERT INTO links (code, url, created_at) VALUES (?, ?, ?)',
        code, url, Date.now(),
      );
      return code;
    } catch (e) {
      if (!isUniqueViolation(e)) throw e; // a real error, not a collision
    }
  }
  throw new Error('could not allocate a code after five attempts');
}
```

Use a cryptographically random source, not `Math.random`, because a guessable code is a privacy leak: someone can enumerate other people's links. The retry loop is the collision handling, and it is also why random codes scale: each server generates and inserts independently, and the database sorts out the rare clash.

## Step 3: Stand up the service and the redirect

A minimal Node server with a Postgres or SQLite client is enough. Keep the handlers thin and push the logic into functions you can test without a socket.

```ts
app.post('/links', async (req, res) => {
  const url = validateUrl(req.body?.url);      // throws on a bad scheme
  const code = await createLink(db, url);
  res.status(201).json({ code, short_url: `${BASE}/${code}` });
});

app.get('/:code', async (req, res) => {
  const url = await lookupUrl(req.params.code);
  if (!url) return res.status(404).send('no such link');
  res.redirect(302, url);
});
```

`validateUrl` is a security boundary, not a nicety. Accept only `http` and `https`, reject `javascript:` and `data:`, and reject anything that does not parse as an absolute URL. A shortener that will redirect to `javascript:` is a cross-site scripting hole with a friendly name.

## Step 4: Put a cache in front of the read path

Reads outnumber writes by orders of magnitude: one person creates a link, thousands click it. The read path should not touch the database every time. Put a [[key-value store]] like [[redis]] in front, keyed by code, holding the URL with a time to live.

:::figure[tcp-handshake]

Use the [[cache-aside]] pattern: on a `GET`, read the cache first, and on a miss read the database and fill the cache. Write the value into the cache when you create a link too, so the first click is already warm. Two details matter. Cache negative results, an empty marker for a code that does not exist, or a flood of requests for a bad code will all miss and hit the database. And add a little jitter to the time to live, so a batch of codes that were cached together does not all expire in the same second and stampede the database at once.

:::figure[socket-lifecycle]

Keep connections to the database and the cache open and pooled. A fresh [[TCP]] connection per request costs a handshake and a slow start, which is far more than the lookup itself.

## Step 5: Add a rate limit

One client with a runaway script can consume all your capacity, so limit each client to a number of requests per second. The [[token bucket]] is the standard shape: a bucket holds up to `capacity` tokens, refills at `rate` per second, and each request takes one token. An empty bucket means reject.

```ts
// Atomic in Redis: refill by elapsed time, then take one token.
// KEYS[1] = bucket key, ARGV = capacity, rate, now_ms
const script = `
local cap = tonumber(ARGV[1])
local rate = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) / 1000 * rate)
local allowed = tokens >= 1
if allowed then tokens = tokens - 1 end
redis.call('HMSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('EXPIRE', KEYS[1], 3600)
return allowed and 1 or 0
`;
```

Run the script on the server side of Redis so the refill and the take are one atomic step, or two concurrent requests will both see the last token. Return `429 Too Many Requests` with a `Retry-After` header when the bucket is empty. The bucket should fail open: if Redis is down, let the request through, because a rate limiter that takes the whole API down with the cache is worse than the abuse it prevents. Stripe's write-up on rate limiters is the reference for this pattern, including the choice between `429` and `503` and the reasons to dark-launch a new limit before enforcing it.

## Step 6: Make it survive several servers

The random-code design scales because it needs no shared counter. Run as many app servers as you like behind a [[load balancer]], and let the database primary be the single point that arbitrates code uniqueness. Reads can go to replicas; the write path is the only one that needs the primary. This is the trade from the Dynamo paper in miniature: prefer a design where each node can act alone and let the rare conflict be resolved by a unique constraint, over one that needs a lock to make progress.

## What to check

Write tests for the behaviour that is hard to see by hand:

- Base 62 round trips: encode then decode returns the same number, including zero.
- Collision retry: force the first generated code to already exist and assert the second attempt succeeds.
- Redirect: a known code returns a redirect with the stored URL and the status you chose.
- Cache: the first read misses and fills, the second read is served from the cache, and an unknown code is negatively cached.
- [[Rate limit]]: the boundary. `capacity` requests pass, the next is rejected, and after enough time the bucket refills.
- 404 for an unknown code, and 400 for a `javascript:` URL.
- Concurrency: two simultaneous `POST`s of the same URL both return, and the codes are distinct or the same by your stated rule.

The failure modes worth trying on purpose:

- The hot key. One code gets most of the traffic, and a cache eviction sends a burst straight to the database.
- The [[cache stampede]]. Expire a popular key and watch how many requests reach the database in the same second.
- The unbounded table. The links table only grows. Decide now whether you keep expired links, and what "expired" means.
- Open redirect. Try to store `//evil.example` and `javascript:alert(1)` and confirm both are rejected.
- The limiter as an outage. Stop Redis and confirm the API keeps serving.

## Where to go next

Read module 43 for the [[relational model]], indexes, and transactions that make the unique constraint work; module 46 for the [[HTTP]] semantics behind status codes, redirects, and [[idempotency]]; and module 44 for replication, partitioning, and consistency, which is what you are really choosing when you decide where the counter lives.
