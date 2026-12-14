// HTTP layer for the URL shortener. Thin handlers, logic in shortener.js.
//
// Guide: /build/url-shortener
//   Step 1 defines the API:
//     POST /links  { "url": "..." } -> { "code": "...", "short_url": "..." }
//     GET  /{code} -> redirect to the stored URL
//     GET  /{code} for an unknown code -> 404
//   Step 3 stands up the service and the redirect.

import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { validateUrl, LinkStore } from './shortener.js';

const store = new LinkStore();

// Step 4: a cache (Redis, keyed by code) goes in front of the store.
// Step 5: the rate limiter goes in front of it, before the load arrives.

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'GET' && url.pathname === '/health') {
    return send(res, 200, { status: 'ok' });
  }

  if (req.method === 'POST' && url.pathname === '/links') {
    // TODO (Step 5): take a token here and return 429 with Retry-After when
    // the bucket is empty.
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      } catch {
        return send(res, 400, { error: 'invalid json' });
      }
      try {
        const clean = validateUrl(body.url);
        const code = store.create(clean);
        const host = req.headers.host || 'localhost';
        return send(res, 201, { code, short_url: `http://${host}/${code}` });
      } catch (e) {
        return send(res, 400, { error: e.message });
      }
    });
    return;
  }

  if (req.method === 'GET' && /^\/[^/]+$/.test(url.pathname)) {
    // Step 3: a 302 keeps every click going through the server, so you can
    // measure. A 301 lets the browser remember the target forever.
    const code = url.pathname.slice(1);
    const target = store.lookup(code);
    if (!target) return send(res, 404, { error: 'no such link' });
    res.writeHead(302, { location: target });
    return res.end();
  }

  send(res, 404, { error: 'not found' });
}

export function createServer() {
  return http.createServer(handle);
}

// Start only when run directly (`node server.js`), not when imported by tests.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT) || 8787;
  createServer().listen(port, () => {
    console.log(`url-shortener listening on http://localhost:${port}`);
  });
}
