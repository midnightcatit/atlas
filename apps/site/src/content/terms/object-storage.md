---
tier: working
domain: storage
related: [object store, block storage, google file system, colossus]
last_reviewed: 2026-12-18
---

A store for whole blobs of data addressed by key, such as S3 or GCS. Simple and cheap, and slow to list or search.

## In plain terms

:::plain[In plain terms]
[[Object storage]] keeps each item as one whole blob, named by a key that looks like a file path, and returns the entire blob when asked. There is no way to change a few bytes in the middle; you replace the whole object. That simplicity is what makes it cheap and almost impossible to outgrow, which is why it is the default place to keep photos, videos, backups and logs.
:::

## A concrete example

A photo app stores each upload under a key such as users/4821/photo-9f3a.jpg. The object holds the image bytes plus metadata like its content type. Reading it is one GET that returns the whole file; changing it means a PUT of the whole file again. Listing a prefix such as users/4821/ returns that user's photos, but listing the whole bucket to count or search is slow and billed per request, which is why a [[search index]] sits beside the objects.

## Where you meet it

You meet it as Amazon S3, Google Cloud Storage, Azure Blob Storage or the open-source MinIO. Nearly every backup system, data lake and static website uses it, and the CDNs in front of them cache objects pulled from it. A service that stores user uploads is almost always talking to object storage behind the scenes.

## Related terms

- [[object store]]
- [[block storage]]
- [[google file system]]
- [[colossus]]

## Used in

- [Design a photo feed](/design/photo-feed)
- [Design a price tracker](/design/price-tracking)
- [Design a video streaming service](/design/video-streaming)
- [Design a web crawler](/design/web-crawler)
- [Design a web search engine](/design/search)
- [Design an analytics pipeline and warehouse](/design/analytics-pipeline)
- [B2B SaaS: a click in a web app](/journeys/saas)
- [Quant: a tick, end to end](/journeys/quant)
- [Quant: a tick, end to end: Data pipeline](/journeys/quant/data-pipeline)
- [Storage](/cloud/cloud-storage)
