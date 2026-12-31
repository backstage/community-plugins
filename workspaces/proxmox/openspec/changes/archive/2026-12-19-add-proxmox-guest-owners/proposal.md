# Proposal

## Why

The catalog module gives every ingested entity the same configured owner, usually the infrastructure team. So the catalog knows that a machine exists and not whose it is: ownership pages are empty, permissions by owner are impossible, and the reports cannot tell a team about its own machines. Proxmox usually knows the owner already — in a tag, in the pool the guest is in, or in its description, where the self-service templates of this workspace write "owned by group:default/team-a".

## What Changes

- **Owner of a guest from Proxmox (catalog module):** new optional configuration `catalog.providers.proxmox.ownership` with three sources, used in this order for every virtual machine and container:
  1. **Tag:** `tagPrefix: owner-` makes the tag `owner-team-a` the owner `group:default/team-a`.
  2. **Description:** `description: true` reads "owned by …" or "Owner: …" from the description (notes) of the guest.
  3. **Pool:** `pools` maps a resource pool to an owner.
     A guest none of them applies to keeps the configured `owner`, as do nodes and instances.
- Without the new configuration nothing changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/catalog-entities`: the owner of a guest entity can come from Proxmox.

## Impact

- `@backstage-community/plugin-catalog-backend-module-proxmox`: configuration, config schema, mapping (minor).
- Reading the description costs one extra read per ingested guest and refresh (its configuration; `VM.Audit`), and only when `description` is enabled and no owner tag decides first. The other sources cost nothing.
- The owner is not checked against the catalog; an owner that does not exist shows as a dangling reference, like any other.
