# Design

## Context

`actions/inventory.ts` registers `list-guests`, `get-report` and `get-health` through `registerProxmoxInventoryActions`, with helpers for the permission decision, the `connection` filter and the common output. `ProxmoxCapacityService.getCapacity` and `ProxmoxMaintenanceService.getMaintenance` take credentials and an optional inventory filter, as the report service does.

## Decisions

- **Same file, same helpers.** The two actions differ from `get-report` only in the service they call and the shape they return.
- **`connection` filters the answer** by the instance of each entry. Warnings are passed on whole: they name their instance.
- **Output schemas list the fields** an agent needs to reason (names, counts, figures) and pass the rest through, so that a field added to the types does not need a schema change.
- **Dry-run safe**, like the other read-only actions.

## Risks / Trade-offs

- `get-capacity` reads a month of history per storage; an agent that calls it in a loop is expensive. The description says what it reads.
