---
title: Design a live streaming service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - IETF, RFC 8216, HTTP Live Streaming (HLS), 2017
  - IETF, RFC 3550, RTP: A Transport Protocol for Real-Time Applications, 2003
  - Twitch Engineering, "Low Latency HLS", 2019
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A live streaming service ingests live video and fans it out to viewers at low latency. Unlike video on demand, there is no file to transcode ahead of time: the stream must be repackaged and delivered as it arrives, and the delay between streamer and viewer is the number that matters.

:::hurry[In a hurry]
A live streaming service ingests live video and fans it out to viewers at low latency. There is no file to pre-transcode, so the stream is repackaged in real time into a small ladder of short segments and a rolling manifest that is rewritten every few seconds, kept to two or three renditions so the transcode adds little latency. Segments fan out through the edge, so one stream reaches many viewers without the origin serving each, and the edge holds only the recent segments. The failure that bites is backpressure: a viewer who falls behind must drop to a lower rendition or skip segments and never buffer without bound, or the delay grows and the viewer falls further behind until the stream is unwatchable. The trade-off is a short buffer, which means quality is traded for staying live, so a hiccup shows as a brief drop in picture rather than a pause.
:::

:::plain[In plain terms]
Someone broadcasts live, and thousands watch seconds behind. The video arrives as a continuous stream, is repackaged on the fly, and is pushed to viewers through servers near them. The point is to keep the delay small, so the system trades a little quality for speed.
:::

## Requirements

- Ingest a live stream from a broadcaster.
- Repackage into a format players can consume, in real time.
- Fan one stream out to many viewers at low latency.
- Adapt to each viewer's network, like on-demand video.
- Handle a sudden spike in viewers, such as a popular stream.

Below the line: chat, moderation, and recording the stream for replay. The stream is ephemeral; latency and [[fan-out]] are the constraints. A few seconds of delay is acceptable; a stall or a large drift is not.

## Core entities

- **Stream:** one live broadcast, identified and addressed by a key.
- **Ingest point:** the server the broadcaster sends to, the entry of the pipeline.
- **Segment:** a short slice of video produced in real time.
- **Viewer:** one playback session, the unit of fan-out.

## API

```text
RTMP/WHIP  ingest://live/{key}      # broadcaster in
```

```http
GET /live/{key}/manifest.m3u8
GET /live/{key}/seg_1024.m4s
```

The broadcaster pushes to an ingest endpoint; viewers pull segments and a manifest that is rewritten every few seconds as new segments appear.

## High-level design


:::beginner[Like I'm new]
Live streaming is sending video to many people at the moment it happens, with as little delay as possible. Unlike a recorded video, there is no finished file to prepare ahead of time; the video is arriving as it is sent, so the system has to package and deliver it on the fly.

The way it works is to cut the incoming video into short pieces, a few seconds each, and make a small number of versions at different quality levels. A constantly updated list tells players which pieces exist and where to get them. The pieces are copied out to servers near the viewers, so one stream can reach a huge audience without the original source sending to each viewer separately.

The tricky part is a viewer whose connection is slower than the stream. If the player just waits and collects the missing pieces, it falls further and further behind, and the delay grows until the viewer is watching something minutes old. So the player keeps only a short buffer and, when it falls behind, drops to a lower quality or skips ahead, staying close to live rather than trying to catch up perfectly. Think of a live radio broadcast: if you fall behind you do not rewind, you just tune back in, even if you miss a moment. The one idea to carry: cut the stream into small pieces, spread them near the viewers, and never let a slow viewer drift behind by buffering.
:::
1. The broadcaster pushes the stream to an ingest point.
2. The ingest repackages the stream and produces a small ladder of renditions, each split into short segments.
3. Segments are published to a [[message queue]] and pushed to the edge.
4. A [[cdn]] serves segments to viewers close to them.
5. Viewers pull the manifest and the latest segments, buffering a few seconds.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The design is a live pipeline with a short buffer at every hop. The ingest transcodes a small ladder of renditions, kept to two or three so the transcode adds little latency, and the manifest is rewritten every few seconds so players see new segments immediately. Fan-out goes through the edge, so one stream reaches many viewers without the origin serving each. The failure that bites is backpressure: a viewer or an edge node that falls behind must drop to a lower rendition or drop segments, never buffer without bound, or the delay grows until the stream is useless. The edge holds only the recent segments, so a slow viewer skips ahead rather than falling further behind.

## Check yourself

:::check[Why must a slow viewer drop to a lower rendition rather than buffer?]
Unbounded buffering grows the delay until the stream is useless. The edge holds only the recent segments, so a viewer that falls behind skips ahead or takes a lower rendition rather than falling further behind.
:::
