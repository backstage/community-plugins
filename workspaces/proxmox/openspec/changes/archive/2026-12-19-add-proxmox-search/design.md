# Design

## Context

Backstage search asks collators for documents on a schedule and keeps them in a search engine. A collator declares a type and, optionally, a `visibilityPermission`; a document may carry `authorization.resourceRef`, and the search backend then authorizes each result for the user before returning it. The Proxmox permissions are resource permissions since the permission rules change, and the Proxmox backend resolves `instance:`, `node:` and `guest:` references. The catalog module of this workspace already reads Proxmox from another plugin: it resolves the connections for its own plugin id and uses `ProxmoxClient` directly.

## Goals / Non-Goals

**Goals:** everything that has a page on the Proxmox page is found by name, id, tag, node or pool; nobody finds what the page would not show them; nothing to configure beyond installing the module.

**Non-Goals:** indexing storages, tasks, snapshots or guest configuration; a search box on the Proxmox page; a filter facet for the search page; near-real-time updates.

## Decisions

- **A module of the search backend in a package of its own,** `plugins/search-backend-module-proxmox`, named after the convention (`search-backend-module-<name>`). It reads Proxmox directly through the node library, like the catalog module: the inventory API of the Proxmox backend takes user credentials only, and a collator has none. Connections are resolved for the plugin id `search`, so that indexing can be given a read-only token of its own.
- **One read per connection:** `/cluster/resources` has the nodes and guests with name, status, tags and pool. Nothing else is read; the instance document needs only the connection.
- **Text is a sentence of the facts,** because the search engines search title and text: "Virtual machine 101 on node pve1 of Homelab (pve.example.com:8006). Status: running. Tags: web, prod. Pool: team-a." The facts are also fields, for the result item and for engines that can filter on them.
- **Authorization is the search backend's.** `visibilityPermission = proxmoxInventoryReadPermission` and `authorization.resourceRef = stringifyProxmoxResourceRef(…)` per document. With a plain policy that is one decision per query; with a conditional one the permission framework asks the Proxmox backend about the resources of the results. Nothing permission-related is implemented in the module. The search backend filters only when `permission.enabled` is `true`, like every other part of Backstage; a test runs the real search backend with the collator under an allowing, a denying and a conditional policy.
- **Partial results, but never an empty index by accident.** A failed connection is skipped with a warning; if all fail the generator throws, which makes the search backend keep what it had.
- **`pagePath` is configuration,** because a collator cannot know where the frontend mounts the Proxmox page. Default `/proxmox`, the default path of the page.
- **Result item in the Proxmox frontend plugin,** as a `SearchResultListItemBlueprint` extension with a predicate on the type, so that apps on the new frontend system get it by installing the plugin. It follows the default item of the search library (list item, highlight, analytics) and adds the kind, status and tags.
- **Document type in the common package,** shared by the module and the item.
- **Search in the dev app,** with the in-memory engine, to try it.

## Risks / Trade-offs

- **Up to a schedule interval stale.** A guest created a minute ago is not found yet, and one that was deleted leads to a page that says it does not exist. Acceptable for search; the interval is configurable.
- **Conditional decisions cost at query time:** the permission framework resolves each Proxmox result through the Proxmox backend (one resource list read per instance and batch). Only for users with conditional decisions.
- **Another consumer of the connection config:** a connection restricted with `match.plugins` has to list `search`, or nothing is indexed. The log says so at startup.
