---
title: Design a proximity service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Uber Engineering, "H3: Uber's Hexagonal Hierarchical Spatial Index", 2018
  - Yelp Engineering, "Searching the World", 2016
  - Google, "S2 Geometry", 2024
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A proximity service finds nearby places ranked by distance and relevance. It is a search problem with a location filter: the places are mostly static, but the query is "what is near this point", and the answer must come back fast for any point on earth. The design indexes places by location, then ranks the nearby matches by relevance and distance.

:::hurry[In a hurry]
A proximity service finds nearby places ranked by distance and relevance. It is a search problem with a location filter: the places are mostly static, but the query is what is near this point, and the answer must come back fast for any point on earth. The design indexes places by location, then ranks the nearby matches by relevance and distance. The index is a spatial one, and the choice is the cell scheme. A grid or a quadtree splits the map so a radius query reads a bounded number of cells, and the cells are sharded, so a query fans out only to the shards that overlap the radius. Ranking blends distance with relevance, because the closest place is not always the best answer. The failure that bites is density: a cell that holds thousands of places makes one shard slow, so cells are subdivided as they fill. A [[search index]] holds the attributes for filtering, with the cell as a filter, so a query is a location range plus a relevance filter.
:::

:::plain[In plain terms]
You open a map app and it shows the cafes around you, closest and best first. The places do not move, so the system can precompute a location index. A query finds the places inside a small area around your point and ranks them, so it never scans the whole list.
:::

## Requirements

- Store places with a location and attributes.
- Query the places within a radius of a point, ranked.
- Support filters such as category, hours, and rating.
- Answer in milliseconds for any point, worldwide.
- Handle a very dense area without one node doing all the work.

Below the line: reviews, photos, and personalization. Places change rarely, so the index is built once and updated in place. Reads dominate, and a dense city is the scaling case, not the global count.

## Core entities

- **Place:** a business or point of interest, with a location and attributes.
- **Location:** a latitude and longitude, mapped to a spatial cell.
- **Category:** a filter such as restaurant or pharmacy.
- **Index entry:** a place under its cell, the unit a radius query reads.

## API

```http
GET /v1/places?near=37.77,-122.42&radius=1000&category=cafe&limit=20
```

```json
{ "places": [ { "id": "p_1", "name": "...", "distance_m": 220, "score": 0.9 } ] }
```

The query carries a point, a radius, and filters. The result is a ranked list with distances, so the client can place them on a map.

## High-level design

1. Places are indexed by the cell that contains them, with attributes alongside.
2. A query maps the point to a cell and reads every cell the radius overlaps, including subdivided ones, so a place inside the radius is not missed.
3. Candidates are filtered by category and attributes.
4. Candidates are ranked by distance and a relevance score.
5. The top results are returned; the client draws them on the map.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a city map covered in a grid of squares, and every cafe, pharmacy, and shop placed in the square where it stands. To find what is near you, you do not walk the whole city; you look in your square and the few around it, then pick the best few from what you find. That is a proximity service: it cuts the world into cells so a question about what is nearby reads only a small part of the map.

The first idea is the cell scheme, which is the real decision. Squares of a fixed size, or squares that split into smaller squares when they get crowded, both work: either way, a search around a point touches a bounded number of cells instead of every place on earth. The cells are spread across many machines, so a query only wakes the machines whose cells overlap your small area.

The second idea is that near is not the same as best. The cafe next door may be worse than one two blocks away, so the results blend how close a place is with how good it is.

The third idea is the thing that breaks it: crowding. If one square holds thousands of places, the machine for that square becomes the slow one while the rest idle. So squares split as they fill, which keeps the work per square small. For the filters people use, a separate index holds the attributes with the cell as one more filter, so a query is a small area plus a quality filter. The one idea: cut the world into cells, spread the cells across machines, split the crowded ones, and rank by distance and quality together.
:::

The index is a spatial one, and the choice is the cell scheme. A grid or a quadtree splits the map so a radius query reads a bounded number of cells, and the cells are sharded, so the query fans out to the shards that overlap the radius. Ranking blends distance with relevance, because the closest place is not always the best answer. The failure that bites is density: a cell that holds thousands of places makes one shard slow, so cells are subdivided as they fill. A [[search index]] holds the attributes for filtering, with the cell as a filter, so a query is a location range plus a relevance filter.

## Check yourself

:::check[Why are cells subdivided as they fill?]
A cell that holds thousands of places makes one shard slow under a radius query. Subdividing as density rises keeps the work per cell bounded, and the query fans out only to the shards that overlap the radius.
:::
