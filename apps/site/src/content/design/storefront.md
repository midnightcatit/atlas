---
title: Design an e-commerce storefront
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Amazon, "Dynamo: Amazon's Highly Available Key-value Store", SOSP, 2007
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 2, 2022
  - Shopify Engineering, "Scaling Shopify", 2021
---

An e-commerce storefront serves a catalog, a cart, and a checkout at scale. The catalog is read constantly and changes rarely; the cart is per-user and changes often; the checkout must be exactly right. Those three have different shapes, so the design gives each its own store and its own scaling, and joins them at the edges.

:::plain[In plain terms]
An online shop shows products, lets you add them to a cart, and takes payment. Browsing happens far more than buying, so the product pages are cached everywhere. The cart is small and personal, and checkout has to charge you once and not oversell, so it uses the careful tools.
:::

## Requirements

- Browse and search the catalog, with filters.
- Add items to a per-user cart that survives a session.
- Check out: reserve stock, take payment, create an order.
- Keep the catalog fresh as prices and stock change.
- Survive a sale that sends a burst to a few products.

Below the line: recommendations, reviews, and personalization. The catalog read is cache-friendly and can be eventually consistent; the checkout is not. A cart is cheap to lose at the margins; an order is not.

## Core entities

- **Product:** a catalog item with attributes, price, and stock.
- **Cart:** a per-user list of items and quantities.
- **Order:** a committed purchase with line items and a payment.
- **Inventory:** the stock count per product, the contended resource.

## API

```http
GET  /v1/catalog?q=...&category=...
POST /v1/cart/items      { "sku": "A1", "qty": 2 }
POST /v1/checkout        { "payment": ... }
```

```http
HTTP/1.1 201 Created
{ "order_id": "o_9", "status": "paid" }
```

The catalog read is cached; the cart write is small; the checkout is a transaction that reserves stock, charges, and writes the order.

## High-level design

1. The catalog is indexed in a [[search index]] and served from a [[cdn]] and cache.
2. The cart is a small per-user record in a [[key-value store]].
3. Checkout reserves stock with an [[idempotency key]] of its own, so a retry does not decrement the inventory twice.
4. Payment is taken with an idempotency key, so a retry does not double-charge.
5. The order is written, and the cart is cleared, in one step.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The catalog and the checkout are separate systems on purpose. Catalog reads go to a [[search index]] behind a cache and a [[cdn]], so a product page is served without the database, and the index is fed by events. The cart is a key-value record, cheap and disposable. The contended resource is inventory: a checkout decrements it atomically, and the payment carries an idempotency key so a retry is safe. The failure that bites is the sale that sends a burst to one product: the inventory row becomes hot, so the count is held in memory and decremented there, with the relational store as the authority it is rebuilt from, and the checkout is decoupled from the browse path.

## Check yourself

:::check[Why is the inventory count held in memory and decremented there?]
A sale sends a burst to one product, so the inventory row becomes hot. Holding the count in memory and decrementing it there keeps the burst off the store, with the relational store as the authority it is rebuilt from, and payment carries an idempotency key.
:::
