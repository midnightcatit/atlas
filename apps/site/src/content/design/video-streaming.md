---
title: Design a video streaming service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Amazon, "Amazon S3", AWS Documentation, 2024
  - DASH Industry Forum, "MPEG-DASH", 2024
  - IETF, RFC 8216, HTTP Live Streaming (HLS), 2017
  - Netflix Technology Blog, "Encoding at Scale", 2015
---

A video streaming service lets people upload video, transcodes it into formats clients can play, stores it, and streams it to billions of views. The design splits into two very different halves: the upload and transcode path, which is slow and batch-like, and the delivery path, which is a read-heavy problem solved by a [[CDN]]. The player adapts to the network by switching between renditions.

:::plain[In plain terms]
Someone uploads a video, and the service turns it into many versions at different sizes so any device can play it smoothly. The versions are stored cheaply and served from servers near each viewer. The viewer's player picks a version based on their connection and switches as the network changes.
:::

## Requirements

- Accept an upload and store the original.
- Transcode into multiple resolutions and codecs.
- Stream with adaptive bitrate, so playback survives a slow network.
- Serve views from the edge, worldwide, without hitting one origin.
- Handle a video that suddenly goes viral.

Below the line: captions, thumbnails, and recommendations. The upload is rare and the view is constant, so the two paths scale independently. A view must start in a second or two and never rebuffer.

## Core entities

- **Video:** the original upload and its metadata.
- **Rendition:** one transcoded version, at a resolution and bitrate.
- **Segment:** a few seconds of a rendition, the unit a player fetches.
- **Manifest:** the list of renditions and segments a player chooses from.
- **View:** one playback session, the unit counted.

## API

```http
POST /v1/videos        <bytes>
GET  /v1/videos/{id}/manifest.mpd
GET  /v1/videos/{id}/1080p/seg_042.m4s
```

The upload returns a video id. The player fetches the manifest, then segments from the CDN, switching renditions as the network changes.

## High-level design

1. The client uploads the original, which is stored in an [[object storage]].
2. A transcode job is enqueued to a [[batch engine]], producing renditions and segments.
3. The renditions are written back to the [[object store]], behind a [[cdn]].
4. A manifest is generated, listing renditions and segment urls.
5. A view fetches the manifest and segments from the edge, adapting bitrate.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Transcoding is a batch [[fan-out]]: one original becomes many renditions, so the work spreads across a batch engine. Delivery is pure edge: segments are immutable and cached at the [[cdn]] with a long ttl, so a viral video is served from cache. The player holds a small buffer and switches rendition on a segment boundary, so a dip in bandwidth lowers quality, and a stall happens only when the network drops below the lowest rendition's bitrate. The failure that bites is a cold popular video: if segments are not pre-warmed at the edge, the first views hit the origin, so popular videos are pushed to the edge ahead of demand and the manifest points at cache-friendly urls.

## Check yourself

:::check[Why is a cold popular video the failure that bites?]
If segments are not pre-warmed at the edge, the first views hit the origin. Popular videos are pushed to the edge ahead of demand and the manifest points at cache-friendly URLs, while the player switches rendition on a segment boundary.
:::
