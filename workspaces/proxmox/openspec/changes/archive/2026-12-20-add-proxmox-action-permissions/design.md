# Design

## Context

`registerProxmoxActions` registers the connection-scoped actions; each resolves its connection from the optional `connection` input and acts with the connection's token. Actions are invoked with the credentials of the caller (the user who started a template, or the caller of an agent). The plugin has a permission resource type `proxmox-resource` with rules (instance, pool, tag, kind), `ProxmoxPermissionResources.find(address)` to read the resource an address names, and `createConditionAuthorizer` to match a conditional decision against it — all used by the power API of the router. `registerProxmoxActions` already wraps the registry to hear when an action ends.

## Decisions

- **One check in the wrapper, not seventeen in the actions.** A table maps every writing action to its permission and to what it is about (`guest`, `node` or `instance`). The wrapper authorizes before the action runs. A test compares the table with the registered actions: every action that is not read-only must be in it, and no other.
- **Six permissions, by what is done**, not one per action and not one for all: a policy wants to say "developers may power and resize, only the platform team deletes and drains". Power reuses `proxmox.guest.power`, so that the API and the actions cannot disagree.
- **Resource permissions**, like the existing two, so the existing conditions apply. For an `ALLOW` nothing is read; for a conditional decision the resource is read from Proxmox first, as the power API does.
- **What an action is about** comes from its input: `vmid` and the connection for a guest, `node` and the connection for a node, the connection for the instance. Creating is decided for the node, as the guest does not exist yet; a condition on tags or pools therefore never matches a creation, which is the safe reading.
- **The check is a dependency of the registration** (`authorize`), built by the plugin from the permissions service, the resources and the rules. The test harness always wires it, allowing by default.
- **Services are not users:** the permissions service lets service credentials pass, as everywhere in Backstage.

## Risks / Trade-offs

- **Breaking for deny-by-default policies.** The changeset says which permissions to allow.
- **`update-pool` can add guests to a pool** with only the pool permission; a policy that keys on pools should treat `proxmox.pool.manage` as the powerful permission it is.
- **`clone-vm` is decided for the node of the source**, not also for a different target node.
- **Reading a single resource through an action** (`get-vm`, `get-container`, `list-nodes`) is still unchecked; a follow-up.
