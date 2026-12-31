# Design

## Context

`ProxmoxInventoryService.getInventoryWithEntities(credentials)` reads the catalog as the caller and every connection with `readInstance`, which never throws: a failure becomes an instance entry with an `error`. The results are copied into the inventory with the caller's entity links. The router applies the permission decision afterwards (`filterInventory`). Reports, capacity, maintenance, notifications and the reading actions all go through this method. The spec so far said that nothing is cached.

## Decisions

- **Cache the Proxmox part only**, per connection: the promise of `readInstance`, with the time it was started. Everything that depends on the caller (catalog links, owners, permission filter) is computed per request from it. The connection's token is the same for every caller, so the answer is too.
- **The promise is what is kept**, so that concurrent requests share one read without extra bookkeeping. When it resolves with an `error` entry it is dropped.
- **In memory, per backend instance.** The value is small and short-lived; a shared cache store would add serialisation and a round trip to save a read that takes about as long.
- **10 seconds by default**, well below the 30 seconds of the page's own refresh: an open page still sees changes within one of its cycles. Off in the service unless the plugin passes a time, so that tests and other callers opt in.
- **`fresh` as an option of the read**, exposed as a query parameter. It is not a privilege: it costs what every request cost before.
- **Forgetting after changes:** the power handler of the router calls `forget()`. For scaffolder actions the registry handed to the action modules is wrapped, so that `forget()` runs when any action ends — one place instead of one call per action, and after the action's task has finished.
- **Cached values are not handed out:** instances, nodes and guests were already copied per request; storages now are too.
- **The page:** `useProxmoxInventory` marks a refresh that the user asked for and passes `fresh` on that read only.

## Risks / Trade-offs

- **Changes made in Proxmox itself** show up to `cacheSeconds` later in lists and reports. The details of a single resource are not cached.
- **Several backend instances** each keep their own; with the same time it only means that many reads per period.
- **Behaviour change by default.** `cacheSeconds: 0` restores the old behaviour.
