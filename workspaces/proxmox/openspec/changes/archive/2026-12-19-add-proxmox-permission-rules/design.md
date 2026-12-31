# Design

## Context

`proxmox.inventory.read` and `proxmox.guest.power` are basic permissions. The router asks `permissions.authorize` and takes anything but an allow as a denial. The frontend asks for both with `usePermission`: once for the whole Proxmox page, once per power menu. The packages are unreleased, so the shape of the permissions can still change freely.

A guest's pool and tags are part of every entry of `/cluster/resources`, which the detail services read anyway. Nodes, instances and storages have neither.

## Goals / Non-Goals

**Goals:** policies can limit viewing the inventory and changing power states to an instance, a pool, a tag or a kind of resource; plain allow/deny policies keep working unchanged; no cost for them.

**Non-Goals:** limiting what a catalog entity's "Proxmox" tab shows (the catalog decides who reads an entity); permissions for the scaffolder actions; rules by node, owner or name; hiding the instance totals from someone who may see the instance.

## Decisions

- **One resource type for everything.** `proxmox-resource` with `{ kind, instance, node?, vmid?, storage?, pool?, tags }`. One type means one set of rules for both permissions and one condition language for policy authors. `HAS_TAG` and `IS_IN_POOL` are simply false for what has no tags or pool, so "in pool team-a" shows guests only; `IS_KIND` lets an author add instances and nodes back (`anyOf`). A type per kind would force authors to answer four resource types.
- **Keep the permission names, change their type.** A policy that matches by name or with `isPermission` is unaffected. Two extra permissions ("read some" next to "read all") would give administrators two knobs for one question.
- **Rules and conditions live in the node library**, as the catalog keeps its in `plugin-catalog-node`: a policy module should not depend on a backend plugin. The backend registers them with `permissionsRegistry.addResourceType` and uses the registry's ruleset, so rules added by a module are honoured too.
- **Rule parameters are Zod v3 schemas** (`zod/v3`), like the catalog's rules in this Backstage release. The packages allow Zod 3.25 and 4; the permission library reads a v4 schema as a standard schema only when Zod is 4.2 or newer and would misread it otherwise.
- **Enforcement in the router.** `authorizeConditional` replaces `authorize`. Allow and deny behave as today. For a conditional decision the router builds the resource and applies the conditions with `createConditionAuthorizer`: the list is filtered in memory after reading (there is no query to push conditions into; `toQuery` returns the same predicate); a single instance or node is built from the address alone; a single guest is looked up in `/cluster/resources?type=vm` for its pool and tags.
- **Not allowed, not "not found".** Under a conditional decision a guest that does not exist is rejected like one that does not match, so the answer does not tell which ids exist.
- **Power by entity is checked against the guest**, after the entity resolved to it. Reading through the entity stays as it is.
- **`getResources` for the framework.** Resource references are `instance:<host>`, `node:<host>/<node>`, `guest:<host>/<vmid>`; the common package builds and parses them. One `/cluster/resources` read per instance and call. Anything that cannot be resolved is `undefined`, which the framework turns into a deny.
- **The page gate moves to the backend's answer.** `usePermission` cannot ask for a resource permission without a resource (it answers "deny"), and "may this user see anything" has no single resource. The lists and detail pages therefore show the existing "not allowed" message when a request is rejected with 403; the poller already stops on 403. The cost is one rejected request for a user who is denied.
- **Storages** match `IS_INSTANCE` and `IS_KIND` only. They have no pages and no references.
- **A limited inventory says so.** The response carries `limited: true`, and the lists show a note. Without it a user who sees guests but no instance would be told that no instance is configured.

## Risks / Trade-offs

- **Extra read per request under a conditional decision.** A guest page makes about six requests, each of which looks the guest up once more. It is a light call, only users with conditional decisions pay it, and caching a permission input is not worth a stale answer.
- **Instance figures count everything.** Someone who may see an instance but only some guests still sees how many guests it has and its total usage. Documented; an author who minds leaves instances out.
- **A deprecated overload** (`zod/v3` parameter schemas) is used on purpose, see above; switching is a one-line change once the packages require Zod 4.2.
- **The page no longer avoids the request** of a denied user. Nothing is read from Proxmox for it.
