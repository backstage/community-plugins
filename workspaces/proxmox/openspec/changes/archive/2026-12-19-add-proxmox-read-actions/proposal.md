# Proposal

## Why

The actions of the plugin are published through the actions registry and reach agents through MCP. Nearly all of them change something. An agent that is asked "which of our machines are stopped?" or "is the cluster healthy?" can create and delete guests, but cannot look: it has `list-nodes` and can read one guest whose id it already knows.

## What Changes

- **New read-only actions** that answer from what the Proxmox page shows:
  - `proxmox:list-guests` — the virtual machines and containers of all instances, or one, filtered by status, kind, node, pool, tag or name.
  - `proxmox:get-report` — the findings of the report, all or of some kinds.
  - `proxmox:get-health` — the health of the instances: quorum, nodes, HA and Ceph.
- They require the `proxmox.inventory.read` permission of whoever invokes them, and answer only about what that permission covers — unlike the existing actions, which act with the rights of the Proxmox connection.
- An example template each.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/actions`: the three actions and the permission they require.

## Impact

- `@backstage-community/plugin-proxmox-backend` (minor): actions and templates. They issue the same read requests as the corresponding endpoints.
- Agents and templates gain read access to the inventory within the permission of their caller. A scaffolder task runs with the credentials of the user who started it.
