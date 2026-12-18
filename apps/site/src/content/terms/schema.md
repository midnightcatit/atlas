---
tier: working
domain: data
related: [relational model, primary key, query plan, normalization]
last_reviewed: 2026-12-18
---

The declared shape of a database: the tables, the columns and their types, and the rules a valid row must meet.

## In plain terms

:::plain[In plain terms]
A schema is the declared shape of a database. It names the tables, the columns in each, the type of data each column holds, and rules such as which columns may be empty and which values are allowed. The database enforces the schema, so a row that does not fit is rejected. A schema is the contract between the data and everything that reads it.
:::

## A concrete example

A users table has columns id, an integer and the [[primary key]]; email, text, unique and not null; and created_at, a timestamp with a default of now. Inserting a row with a duplicate email, or with no email, is rejected by the database. Adding a column such as display_name later is a schema change every writer must survive, which is why teams treat migrations carefully.

## Where you meet it

You meet schemas in every [[relational database]]: PostgreSQL, MySQL, [[SQL]] Server. Document stores are often flexible but still define a schema in code with tools such as Mongoose or Zod. Data pipelines keep a schema registry so producers and consumers agree on each message's shape, and the schema is what a query planner uses to choose an execution plan.

## Related terms

- [[relational model]]
- [[primary key]]
- [[query plan]]
- [[normalization]]

## Used in

- [Databases and data modeling](/software/databases)
