---
tier: working
domain: web
related: [http, header, rest, cache-control]
last_reviewed: 2026-12-18
---

A three-digit number in an [[HTTP]] reply whose first digit says the family: information, success, redirect, client error, or server error.

## In plain terms

:::plain[In plain terms]
An HTTP [[status code]] is a three digit number the server sends with every reply to say how the request went. The first digit names the family: 1xx is information, 2xx is success, 3xx is a redirect, 4xx means the client did something wrong, and 5xx means the server did. The last two digits name the specific case, such as 404 for not found or 500 for an internal error.
:::

## A concrete example

A browser asks for a page. If it exists the server replies 200 with the page. If it moved the server replies 301 with the new address and the browser follows it. If the user is not allowed the reply is 403, and if the page does not exist it is 404. If the server's database is unreachable it may reply 500, or 503 if it is deliberately shedding load, which tells a client to retry later.

## Where you meet it

You meet status codes in every web request: in browser developer tools, in the responses of APIs such as Stripe and Google, and in the logs of a [[load balancer]]. A cache keys off them, caching a 200 but usually not a 404, and monitoring tools alert on the share of 5xx responses as a health signal.

## Related terms

- [[http]]
- [[header]]
- [[rest]]
- [[cache-control]]

## Used in

- [Web, APIs, and protocols](/software/web-and-apis)
