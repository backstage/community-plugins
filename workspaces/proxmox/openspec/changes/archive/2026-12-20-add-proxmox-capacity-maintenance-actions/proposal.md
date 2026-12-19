# Proposal

## Why

Agents and templates can list guests, read the report and the health through read-only actions. The two other views of the Proxmox page — capacity ("is there room?") and maintenance ("what is pending?") — have no action, so an agent that is asked where a new machine fits, or which node to drain next, cannot look.

## What Changes

- **`proxmox:get-capacity`**: per instance, node and storage what is there, what is promised to guests, and when storages run full.
- **`proxmox:get-maintenance`**: per node the version, the running kernel, a newer kernel that waits for a reboot, the pending updates and the guests that would have to move.
- Both follow the rules of the existing inventory actions: read-only, the `proxmox.inventory.read` permission of the caller, `connection` as a filter, `limited` in the output.
- An example template each.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/actions`: the two actions.

## Impact

- `@backstage-community/plugin-proxmox-backend` (minor): two actions and templates. They issue the read requests of `GET /capacity` and `GET /maintenance`.
