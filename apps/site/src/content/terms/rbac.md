---
tier: working
domain: security
kind: concept
platform: RBAC
related: [least privilege, authorization, iam, identity provider]
last_reviewed: 2026-12-18
---

Role-based access control: permissions grouped into roles, and roles assigned to identities, instead of per-user rules.

## In plain terms

:::plain[In plain terms]
Role-based access control gives permissions to roles, not directly to people. A role is a named bundle such as editor or billing-admin, and an identity is granted one or more roles. To change what someone can do, you change their roles rather than editing many individual rules. This keeps access manageable as a team grows and people change jobs.
:::

## A concrete example

A deployment pipeline has roles for deployer, which can push to production, reader, which can view logs, and admin, which can change settings. A new engineer gets reader on the first day and deployer after review. When they move to another team you remove deployer. Compare this with granting permissions to each user by hand, where one missed removal leaves a stranger able to deploy.

## Where you meet it

You meet [[RBAC]] in Kubernetes, with Role and RoleBinding, in AWS [[IAM]] policies attached to groups, in Google Cloud, in databases such as PostgreSQL, and in applications like GitHub teams and Grafana. Identity providers such as Okta send role claims that services check. It is one of the most common ways [[least privilege]] is actually enforced.

## Related terms

- [[least privilege]]
- [[authorization]]
- [[iam]]
- [[identity provider]]

## Used in

- [B2B SaaS: a click in a web app: Auth service](/journeys/saas/auth-service)
- [Identity and secrets](/cloud/identity-and-secrets)
