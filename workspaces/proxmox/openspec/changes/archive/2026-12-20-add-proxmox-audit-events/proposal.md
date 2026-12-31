## Why

The backend acts on Proxmox with the rights of its connection, so Proxmox itself only ever sees one API token. Who deleted a guest, emptied a node or was refused is recorded nowhere except for power requests through the HTTP API, which already write an audit event. Platform teams need that trace for every change and every refusal, in the audit log Backstage already has.

## What Changes

- Every action that changes Proxmox writes an audit event with who, what and the outcome. Severity `high` for deleting a guest or a pool and for emptying a node; `medium` for creating, cloning, changing, power and migrating.
- Every route and action writes a failed audit event when the caller is refused by a permission, also for reads, so a denied attempt leaves a trace.
- Sensitive reads can be audited at severity `low`: the full configuration of a guest, what a guest reports about itself (addresses), and the inventory. This is off by default and switched on with `proxmox.audit.reads`. A view that polls does not fill the log: the same read by the same user is recorded once per interval (`proxmox.audit.readsRepeatSeconds`, 5 minutes by default).
- The power routes keep their `guest-power` event; the power actions now write the same event.
- The backend README lists every audit event, its severity and its fields.

Nothing is breaking: no route, action input or output changes.

## Capabilities

### New Capabilities

- `proxmox/audit`: which operations of the Proxmox backend write audit events, with which event id, severity and fields, how refusals are recorded, and when reads are recorded.

### Modified Capabilities

None. `proxmox/guest-power` already requires the audit event of the power routes, which stays as it is.

## Impact

- `plugins/proxmox-backend`: the action wrapper in `actions/index.ts`, the access helpers of `service/router.ts`, the actions that read the inventory, `plugin.ts` (auditor for the actions, new configuration), `config.d.ts`, README.
- New configuration `proxmox.audit.reads` and `proxmox.audit.readsRepeatSeconds`; both optional.
- More audit events for adopters who forward the audit log; the volume of read events is bounded by the repeat interval.
