# Design

## Context

`resolveProxmoxTarget` turns annotations into one of three targets (guest, node, instance). `ProxmoxDetailsService.getDetailsOf` reads the target, `ProxmoxUsageHistoryService.getHistory` its history, and the router exposes both by entity reference. The frontend switches on `details.type` in `ProxmoxCard` and `ProxmoxContent`. The inventory indexes entities per object in `indexEntityLinks`, using the same resolver. Guests are found in `/cluster/resources?type=vm`, whose rows carry `tags` (`a;b`) and `pool`.

## Goals / Non-Goals

**Goals:**

- One more target kind, added along the existing paths, without changing what single-object entities get.
- Membership computed from one cluster-wide request per read.

**Non-Goals:**

- Groups that span several instances.
- Selecting nodes or storages; matching by guest name or pattern.
- Changing what the catalog module ingests.
- Live (5 second) points for the group graphs; they advance with the history, once a minute, like instance graphs.

## Decisions

1. **A fourth target kind `guests`.** `resolveProxmoxTarget` returns `{ kind: 'guests', vmids }` for a list with more than one distinct id, and `{ kind: 'guests', tags?, pool? }` for selectors without `vmid`. A list with one id stays `kind: 'guest'`. Precedence: `vmid`, then `tag`/`pool`, then `node`, then `instance`. Alternative considered: a separate annotation for lists (`proxmox.com/vmids`); rejected, one annotation that grows is easier to explain.

2. **Membership in one pure function.** `selectGuests(resources, target)` filters the guest rows of `/cluster/resources`: by id for lists (reporting ids without a row as `missing`), by tag and pool for selectors (templates excluded). The details service, the history service, the member routes and `indexEntityLinks` all use it, so the views and the inventory cannot disagree.

3. **New details type.** `ProxmoxGuestGroupDetails` in the common package: the details base, `type: 'guests'`, `selector: { vmids?, tags?, pool? }`, `guests: ProxmoxGuestSummary[]` (the summary gains optional `pool`), `runningCount`, `cpu`, `cpus`, `memory`, `disk`, `missing: number[]`. `ProxmoxEntityDetails` becomes a union of four. Totals: counts and totals over all members, used memory and CPU over running members, CPU weighted by CPU count (the same rule as `aggregateUsage` for instances).

4. **Member routes.** `GET /entities/:kind/:namespace/:name/guests/:vmid/details` and `.../guests/:vmid/usage`. Both load the entity with the caller's credentials, resolve the target, require `kind: 'guests'`, compute the membership and answer 404 unless the id is in it; then they delegate to the existing guest details and guest history code. Alternative considered: let the frontend call the inventory routes; rejected, they need the inventory permission, which entity viewers do not have.

5. **Group history.** `getHistory` for `guests` reads the members' RRD data with at most eight requests in flight and feeds them to the existing `aggregateUsagePoints`. `ProxmoxUsageHistory` gains `type: 'guests'` and `missingGuests?: number[]`. Stopped members contribute their totals only, as their rows hold nothing else.

6. **Frontend.** `GuestGroupSummary` (card and top of the tab) and `GuestGroupDetails` (summary card, usage section, members table) next to the existing per-kind components; `usageCardsFor('guests')` returns CPU, memory, network and disk I/O; `appendLiveSample` ignores groups. The open member is the search parameter `vmid` of the tab's address; with it `ProxmoxContent` renders `GuestDetails` fed by the member endpoints, plus an "All guests" link that removes the parameter. Alternative considered: a sub-route of the tab; rejected, the entity content route is owned by the catalog and a search parameter needs no route changes.

7. **Titles.** `describeKind`/`describeName` gain the group: "Guests 101, 102, 201", "Guests tagged shop", "Guests in pool pool-prod", "Guests tagged shop in pool pool-prod".

8. **Entity links.** `indexEntityLinks` keeps its map for single objects and additionally collects group targets per host; `forGuest(host, guest)` takes the guest's id, tags, pool and template flag and adds the entities whose group includes it. The inventory's catalog query is extended to entities with the two new annotations.

## Risks / Trade-offs

- [A broad tag selects hundreds of guests] → the details cost one request regardless; the history costs one per member, limited to eight at a time, and the table is paginated.
- [The token cannot see all guests of a pool] → Proxmox filters `/cluster/resources`, so the group is smaller without an error; documented in the README.
- [Anyone who can edit an entity can point it at any tag] → this is the existing trust model of the entity endpoints (catalog access decides); the README states it for selectors explicitly.
- [Group graphs do not move every 5 seconds] → documented; the table and the bars do, as they come from the details.
