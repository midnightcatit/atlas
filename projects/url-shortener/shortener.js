// Core logic for the URL shortener. No I/O here, so it is easy to test.
//
// Guide: /build/url-shortener
//   Step 1 pins the API and the schema.
//   Step 2 generates a code (a base 62 counter, or a random code).
//   Step 5 adds the rate limit.
//
// This skeleton already does: base 62 encoding, a random code, URL
// validation, and an in-memory link store. The interesting work is left for
// you: the collision retry, the cache, the rate limiter, and the real database.

import { randomInt } from 'node:crypto';

export const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Step 2: encode a counter in base 62. This one works.
export function base62(n) {
  if (!Number.isInteger(n) || n < 0) throw new Error('base62 needs a non-negative integer');
  if (n === 0) return ALPHABET[0];
  let out = '';
  while (n > 0) {
    out = ALPHABET[n % 62] + out;
    n = Math.floor(n / 62);
  }
  return out;
}

// Step 2, the round trip the guide asks you to check: write base62Decode(s)
// and make encode then decode return the same number, including zero.

// Step 2: a random code, drawn from a cryptographically random source.
// A guessable code is a privacy leak, so do not use Math.random here.
export function randomCode(len = 7) {
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[randomInt(62)];
  return out;
}

// Step 3: validateUrl is a security boundary. Accept only http and https.
// A shortener that will redirect to javascript: is an XSS hole.
// TODO: also reject an open redirect such as //evil.example on its own.
export function validateUrl(raw) {
  if (typeof raw !== 'string') throw new Error('url must be a string');
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error('url is not absolute');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('only http and https are allowed');
  }
  return parsed.toString();
}

// Step 1: the schema is a table with code as the primary key.
//
//   CREATE TABLE links (
//     code TEXT PRIMARY KEY, url TEXT NOT NULL,
//     created_at INTEGER NOT NULL, owner_id TEXT
//   );
//
// This skeleton keeps links in memory. TODO: back it with SQLite or Postgres
// so the primary key on `code` enforces uniqueness across servers (Step 6).
export class LinkStore {
  constructor() {
    this.links = new Map(); // code -> { url, created_at, owner_id }
  }

  // Step 2: generate, try to insert, and on a collision generate again.
  // TODO: the retry loop and the unique-violation check (five attempts).
  create(url, ownerId = null) {
    const code = randomCode();
    this.links.set(code, { url, created_at: Date.now(), owner_id: ownerId });
    return code;
  }

  // Step 4: put a cache in front of this call, using the cache-aside pattern.
  lookup(code) {
    const row = this.links.get(code);
    return row ? row.url : undefined;
  }
}
