## Context

The permissions that existed are resource permissions of the type `proxmox-resource`, decided with the rules `IS_INSTANCE`, `IS_IN_POOL`, `HAS_TAG` and `IS_KIND`. The router had one helper for the inventory permission and a separate check for power; the entity routes relied on the catalog alone.

## Goals / Non-Goals

**Goals:**

- One permission per kind of information, so that a policy can give the details without the rest.
- No request to Proxmox before all permissions of a route are given.
- No failing request from the views for what the user is known to lack.

**Non-Goals:**

- New permission rules. The existing four apply to the new permissions.
- Hiding the navigation item of the Proxmox page per user.
- A permission per connection; `IS_INSTANCE` does that.

## Decisions

- **Two permissions per route: how it is reached, and what is read.** `proxmox.entity.read` or `proxmox.inventory.read` first, then the permission of the information. Reusing one permission per kind of information for both ways of reaching a resource keeps the list short; the alternative, a permission per route, would have doubled it without a use.
- **One question to the permission backend per request**, for all permissions of the route, so the added checks cost no extra round trip.
- **Each decision is applied by itself.** With conditions, the resource has to match every conditional decision. A list is cut down to what all of them cover.
- **A group of guests is covered with every member or not at all** for the group as a whole, because its figures are sums. A member that is covered can still be read by itself.
- **Reports, capacity and maintenance keep needing `proxmox.inventory.read`** next to their own permission, since they are made from the inventory.
- **`GET /access` instead of one permission check per card.** A resource permission cannot be asked from the frontend before the resource is known, and one request for all sixteen answers is cheaper than a check per card. It answers `allowed`, `limited` or `denied`; only `denied` is left out by the views, as `limited` depends on the resource and only the backend can tell.
- **The access read is optional in the frontend API**, so an implementation of the API that lacks it leaves nothing out.

## Risks / Trade-offs

- A policy that denies unknown permissions hides the entity views after the upgrade → the changeset names what to allow.
- The first read of a page waits for `/access` → one small request, shared by everything on the page.
- What the user may do is read once per page, so a change of the policy shows after a reload → the backend decides every request anyway.
