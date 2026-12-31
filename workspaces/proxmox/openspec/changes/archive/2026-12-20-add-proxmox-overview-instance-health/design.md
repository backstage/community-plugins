# Design

## Context

`health/InstanceHealthCard.tsx` renders the health of one instance on its page: an internal `Health` component builds a `KeyValueList` with Overall, Quorum, Nodes, High availability, Ceph and Updates, plus warnings, and polls. The overview (`overview/InventoryOverview.tsx`) has the inventory with one entry per instance (with `error` when it could not be read) and the "Needs attention" cards that read once and on refresh (`refreshToken`).

## Decisions

- **Reuse the presentation.** The facts of `Health` are exported as `InstanceHealthFacts` with a `parts` option; the overview shows Overall, Quorum, Nodes, High availability and Ceph. Pending updates are left to "Needs attention", and the per-part warnings to the instance page — the overall level already reflects what matters.
- **One small component per instance** (`overview/InstanceHealthCards.tsx`), each with its own `useReadOnRequest`, so that a slow or failing instance neither delays nor hides the others, and no request is made for an instance the inventory already failed to read.
- **Read once and on refresh,** like the attention cards. The repeated "refresh when the token changes" effect moves into a shared hook `useRefreshOn(token, ...refreshes)`.
- **Placement:** after "Needs attention", before "Nodes": cluster first, machines second.
- **With one instance** the section is still shown; it is the only place on the overview that says "quorate".

## Risks / Trade-offs

- **One health request per instance on opening the page.** With many instances that is many parallel requests; they are independent and the page does not wait. Not polled.
- **A limited permission** may list guests of an instance without covering the instance: the health is then refused and the card says so. That is the rule of the health endpoint, not changed here.
