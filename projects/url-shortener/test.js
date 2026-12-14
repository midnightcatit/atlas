// Tests for the url-shortener starter.
//
// These cover the parts the skeleton already does: base 62 encoding, URL
// validation, and the HTTP routing (health, create, redirect, 404). They will
// keep passing once you add the cache, the rate limiter, and the database.
//
// Guide: /build/url-shortener, "What to check".
// Run: node test.js

import assert from 'node:assert';
import { ALPHABET, base62, randomCode, validateUrl } from './shortener.js';
import { createServer } from './server.js';

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed++;
    console.log('ok   ' + name);
  } catch (e) {
    failed++;
    console.error('FAIL ' + name + '\n  ' + e.message);
  }
}

async function acheck(name, fn) {
  try {
    await fn();
    passed++;
    console.log('ok   ' + name);
  } catch (e) {
    failed++;
    console.error('FAIL ' + name + '\n  ' + e.message);
  }
}

// Step 2: base 62.
check('base62 encodes zero', () => assert.strictEqual(base62(0), '0'));
check('base62 encodes 61 as the last symbol', () => assert.strictEqual(base62(61), 'Z'));
check('base62 rolls over at 62', () => assert.strictEqual(base62(62), '10'));
check('base62 handles a bigger number', () => assert.strictEqual(base62(3844), '100'));

check('a random code is seven symbols from the alphabet', () => {
  const code = randomCode();
  assert.strictEqual(code.length, 7);
  for (const ch of code) assert.ok(ALPHABET.includes(ch), `bad symbol ${ch}`);
});

// Step 3: URL validation.
check('accepts http and https', () => {
  assert.ok(validateUrl('https://example.com/a/very/long/path'));
  assert.ok(validateUrl('http://example.com'));
});
check('rejects javascript: and data:', () => {
  assert.throws(() => validateUrl('javascript:alert(1)'));
  assert.throws(() => validateUrl('data:text/html,x'));
});
check('rejects a relative URL', () => {
  assert.throws(() => validateUrl('/just/a/path'));
});

const server = createServer();
await new Promise((r) => server.listen(0, r));
const base = 'http://127.0.0.1:' + server.address().port;

const postJson = (path, body) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

try {
  // Step 1: the health endpoint.
  await acheck('GET /health returns 200', async () => {
    const r = await fetch(base + '/health');
    assert.strictEqual(r.status, 200);
    assert.strictEqual((await r.json()).status, 'ok');
  });

  // Step 1: POST a well-formed URL returns a code and a short URL.
  let code;
  await acheck('POST /links returns 201 with a code', async () => {
    const r = await postJson('/links', { url: 'https://example.com/a/very/long/path' });
    assert.strictEqual(r.status, 201);
    const body = await r.json();
    assert.ok(body.code, 'no code returned');
    assert.ok(body.short_url.endsWith('/' + body.code), 'short_url does not match the code');
    code = body.code;
  });

  // Step 3: a known code redirects to the stored URL with a 302.
  await acheck('GET /{code} redirects to the stored URL', async () => {
    const r = await fetch(base + '/' + code, { redirect: 'manual' });
    assert.strictEqual(r.status, 302);
    assert.strictEqual(r.headers.get('location'), 'https://example.com/a/very/long/path');
  });

  // Step 1: an unknown code returns 404.
  await acheck('GET /{code} for an unknown code returns 404', async () => {
    const r = await fetch(base + '/doesNotExist');
    assert.strictEqual(r.status, 404);
  });

  // Step 3: a javascript: URL is rejected at the door with a 400.
  await acheck('POST /links rejects a javascript: URL with 400', async () => {
    const r = await postJson('/links', { url: 'javascript:alert(1)' });
    assert.strictEqual(r.status, 400);
  });
} finally {
  await new Promise((r) => server.close(r));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
