---
title: How a service mesh works
last_reviewed: 2026-12-16
references:
  - Istio documentation, istio.io/latest/docs
  - Linkerd documentation, linkerd.io
  - Envoy documentation, envoyproxy.io
---

A [[service mesh]] puts a small proxy next to every service and routes all service-to-service traffic through the proxies. That gives one place to encrypt calls, retry a failure, set a timeout, and collect latency, without changing the code of any service.

:::plain[In plain terms]
A service mesh puts a helper next to each service that every call passes through. In one place it adds encryption, retries, timeouts, and measurement, so each team does not build them again.
:::

## Requirements

### Above the line

- Secure service-to-service traffic.
- Add retries, timeouts, and circuit breaking.
- Collect latency and error telemetry.

### Below the line

- Issue and rotate certificates.
- Split traffic for a canary.
- Do it without app changes.

## Core entities

- **Sidecar:** the proxy beside a service.
- **[[Data plane]]:** the set of proxies.
- **[[Control plane]]:** the part that pushes config.
- **[[mTLS]]:** mutual [[TLS]] between proxies.
- **Policy:** a rule, like a retry budget.

## API

The service makes a normal call to a name. The mesh intercepts it; the code is unaware.

```text
curl http://users-svc:8080/profile
# intercepted: mTLS, timeout 300ms, retry 2x, traced
```

## High-level design

1. A service makes a call to another service by name.
2. Its sidecar intercepts the call and starts mTLS.
3. The sidecar applies the timeout, retry, and circuit rule.
4. The callee sidecar terminates mTLS and forwards the call.
5. Both sidecars report telemetry to the control plane.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The sidecar is the design: by making the proxy, not the app, handle the network, one control plane applies mTLS, retries, timeouts, and telemetry uniformly across every service, and code stays plain. The costs are real. The sidecar adds a hop and latency to every call, so keep the mesh off the one path that cannot afford it. A retry inside the service and a retry in the mesh multiply into a storm, so spend the retry budget at one layer. And decide what the proxies do when the control plane is gone: keep the last policy, or stop.

## Check yourself

:::check[Why must the retry live at one layer?]
A retry inside the service and a retry in the mesh multiply into a storm. The sidecar also adds a hop, so the mesh is kept off the one path that cannot afford it, and what the proxies do when the control plane is gone is decided in advance.
:::
