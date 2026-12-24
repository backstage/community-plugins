# Proposal

## Why

The Proxmox plugins show Proxmox data only through the catalog: an operator sees a node, virtual machine or container only if an entity points at it, and only one at a time. There is no place to look across all configured Proxmox VE instances, to find "every stopped container tagged `prod`", or to inspect a guest that nobody has put in the catalog. Operators need such an overview, and because it exposes the complete inventory and configuration of every connected instance, it must be possible to restrict who may open it.

## What Changes

- Add a **Proxmox page** to the frontend plugin, reachable from the app's main navigation, with three lists across all configured instances: instances, nodes, and virtual machines and containers.
- Add a **filter bar** to the lists: instance (cluster), node, type, status, tags and a text search. Filters are part of the URL.
- Add **detail sub-pages** for an instance, a node and a guest, showing the same details as the entity "Proxmox" tab, for every resource, whether or not a catalog entity refers to it. Lists and details link to the catalog entities that refer to a resource, when there are any.
- Add an **inventory API** to the backend plugin that returns the instances, nodes and guests of all connections in one response, and the details of a single resource addressed by instance, node or guest id.
- Add a **dedicated permission**, `proxmox.inventory.read`, that the inventory API enforces and the page checks. The existing entity card, entity tab and entity details API are unchanged and keep following catalog access.
- Add the permission and the inventory types to the common package.

Not part of this change: starting, stopping or changing resources from the page; permissions per instance or per resource; usage history.

## Capabilities

### New Capabilities

- `proxmox/inventory`: the permission-guarded backend API that lists the instances, nodes and guests of all connections and returns the details of a single resource without going through a catalog entity.
- `proxmox/inventory-page`: the page in the main navigation with its lists, filter bar and detail sub-pages.

### Modified Capabilities

None. `proxmox/entity-details` and `proxmox/entity-views` keep their requirements; in particular they do not require the new permission.

## Impact

- `@backstage-community/plugin-proxmox-common`: new permission and inventory types; new dependency on `@backstage/plugin-permission-common`.
- `@backstage-community/plugin-proxmox-backend`: new routes under `/api/proxmox/inventory`, registers the permission, new dependency on the permissions services. The details reading is reused from the entity details API.
- `@backstage-community/plugin-proxmox`: new page, navigation item and API methods; new dependency on `@backstage/plugin-permission-react`. The detail components of the entity tab are reused.
- Adopters with a permission policy must grant `proxmox.inventory.read` for the page to work; without a permission backend it is allowed, as is the Backstage default.
- The inventory API uses the connection offered to the `proxmox` plugin and only reads. Each page load issues up to three requests per configured connection.
- READMEs, API reports and changesets of the three packages; dev setup unchanged apart from documentation.
