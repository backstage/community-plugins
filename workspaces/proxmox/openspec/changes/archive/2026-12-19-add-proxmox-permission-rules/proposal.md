# Proposal

## Why

The Proxmox plugins know two permissions, and both are all or nothing: whoever may view the inventory sees every instance, node, storage and guest of every connection, and whoever may change power states may do so for every guest they can see. A portal that serves several teams cannot say "team A sees and restarts the guests in its pool, and nothing else", which is the first thing an administrator asks for before opening the Proxmox page or the power menu to more than the platform team.

## What Changes

- **Resource permissions:** `proxmox.inventory.read` and `proxmox.guest.power` become resource permissions of the new resource type `proxmox-resource`. A policy that allows or denies them keeps working as it is; a policy may now also answer with conditions.
- **Rules:** four rules select resources: by instance (`IS_INSTANCE`), by resource pool (`IS_IN_POOL`), by tag (`HAS_TAG`) and by kind (`IS_KIND`: instance, node, storage, guest). They are registered with the permission framework, and the node library exports them as conditions for policy authors.
- **Enforcement (backend):** with a conditional decision the inventory lists only what matches, every inventory route for a single resource is refused unless that resource matches, and a power request is refused unless the guest matches. The backend also answers the permission framework's questions about single resources, which is what the frontend's permission checks use.
- **Frontend:** the power menu is offered per guest, according to the decision for that guest. The Proxmox page no longer asks for the permission up front, which cannot be answered for "the inventory" any more; it shows the "not allowed" message when the backend refuses.

The Proxmox details of a catalog entity stay available to everyone who may read the entity. The scaffolder actions are not affected.

## Capabilities

### New Capabilities

- `proxmox/permission-rules`: the resource type and rules of the Proxmox permissions, what a conditional decision means for the inventory, for single resources and for power changes, and what policy authors get.

### Modified Capabilities

- `proxmox/inventory`: the inventory permission is a resource permission, and a decision may be conditional.
- `proxmox/guest-power`: the power permission is a resource permission that is decided per guest, also for the power menu.
- `proxmox/inventory-page`: the page learns from the backend that the user is not allowed, instead of asking for the permission first.

## Impact

- `@backstage-community/plugin-proxmox-common`: the two permissions carry the resource type `proxmox-resource`; new helpers for resource references (minor). The packages are unreleased, so nobody has to migrate.
- `@backstage-community/plugin-proxmox-node`: new exports for policy authors: the resource reference, the rules, the conditions and `createProxmoxConditionalDecision`; new dependencies on the permission libraries and the common package (minor).
- `@backstage-community/plugin-proxmox-backend`: registers the resource type, enforces conditional decisions (minor). Only a conditional decision costs something: one more read of the resource list of the instance for each request about a single guest.
- `@backstage-community/plugin-proxmox`: the power menu asks per guest; the Proxmox page drops its up-front permission check (minor).
