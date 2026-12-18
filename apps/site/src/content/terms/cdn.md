---
tier: working
domain: networking
kind: service
related: [cache, anycast, load balancer, dns]
last_reviewed: 2026-12-18
---

A content delivery network: copies of your static data cached on servers near the user, so the request travels less far.

## In plain terms

:::plain[In plain terms]
A CDN keeps copies of your files on many servers spread around the world and serves each user from the one nearest them. Instead of a request travelling across an ocean to your own server, it goes a short distance to a nearby edge. Your origin then sees only the traffic the edges cannot answer, and pages load faster because the data has less distance to cover.
:::

## A concrete example

A user in Tokyo fetching an image from a server in Virginia waits about 150 milliseconds for the round trip, and longer for a large file. Served from a Tokyo edge it is about 10 milliseconds. If 95 percent of requests are answered from the edge, the origin sees one request in twenty, so it can run smaller and cheaper. The edge copies are refreshed on a schedule the site controls, so a change reaches users within minutes.

## Where you meet it

You meet CDNs in the sites you use every day: Cloudflare, Akamai, Amazon CloudFront and Fastly sit in front of a huge share of the web. They serve images, JavaScript and video, and they steer each user to a nearby edge using DNS or [[anycast]], where many machines share one address. The edge is a [[cache]] close to the reader, and the request that no edge can answer is fetched once from the origin and kept for the next user.

## Related terms

- [[cache]]
- [[anycast]]
- [[load balancer]]
- [[dns]]

## Used in

- [Design a live streaming service](/design/live-streaming)
- [Design a photo feed](/design/photo-feed)
- [Design a video streaming service](/design/video-streaming)
- [Design an e-commerce storefront](/design/storefront)
- [51 Cloud networking](/cloud/cloud-networking)
