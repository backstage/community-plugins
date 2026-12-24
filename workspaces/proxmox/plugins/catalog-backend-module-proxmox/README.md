# @backstage-community/plugin-catalog-backend-module-proxmox

## [Proxmox Virtual Environment](https://www.proxmox.com/en/products/proxmox-virtual-environment/overview) (Proxmox VE)

A catalog backend module that ingests the inventory of your Proxmox VE
installations into the Software Catalog: the instances themselves, their
nodes, virtual machines and containers.

## Installation

```bash
yarn --cwd packages/backend add @backstage-community/plugin-catalog-backend-module-proxmox
```

```ts
// packages/backend/src/index.ts
backend.add(
  import('@backstage-community/plugin-catalog-backend-module-proxmox'),
);
```

Installing the module does not add any entity yet: every entity type has to be
enabled in the configuration.

## Configuration

```yaml
catalog:
  providers:
    proxmox:
      instances: true
      nodes: true
      vms: true
      containers: true
      owner: group:default/infrastructure
      schedule:
        frequency: { minutes: 30 }
        timeout: { minutes: 3 }
```

| Option       | Default          | Description                                                 |
| ------------ | ---------------- | ----------------------------------------------------------- |
| `instances`  | `false`          | Ingest one entity per configured Proxmox connection         |
| `nodes`      | `false`          | Ingest the nodes of every instance                          |
| `vms`        | `false`          | Ingest the virtual machines: `true`, or a list of tags      |
| `containers` | `false`          | Ingest the containers: `true`, or a list of tags            |
| `owner`      | `unknown`        | Owner of the ingested entities                              |
| `ownership`  | none             | Takes the owner of a guest from Proxmox, see below          |
| `schedule`   | every 30 minutes | How often the inventory is read, as a scheduler task config |

### Owners from Proxmox

Out of the box every entity gets the configured `owner`. Proxmox usually
knows better whose a machine is, and `ownership` lets the catalog take it
from there. It applies to virtual machines and containers; nodes and
instances keep the configured owner.

```yaml
catalog:
  providers:
    proxmox:
      vms: true
      containers: true
      owner: group:default/infrastructure # when nothing below applies
      ownership:
        tagPrefix: owner- # the tag owner-team-a means group:default/team-a
        description: true # "owned by group:default/team-a" in the notes
        pools:
          pool-dev: group:default/dev-team
          pool-prod: user:default/jane
```

The sources are asked in this order, and the first that names an owner
decides:

| Source        | What names the owner                                                                                                                                                   | Cost                              |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `tagPrefix`   | A tag that starts with the prefix; the rest is the name of a group in the default namespace. Case is ignored. With several, the first by name.                         | none                              |
| `description` | The first `owned by <reference>` or `Owner: <reference>` in the description (notes) of the guest. A group or a user; a name alone is a group in the default namespace. | one request per guest and refresh |
| `pools`       | The owner configured for the resource pool the guest is in.                                                                                                            | none                              |

Each source is used only when it is configured. The description is read for
the guests that are ingested and have no owner tag, six at a time; it needs
`VM.Audit`, which `PVEAuditor` has. A description that cannot be read does
not fail the refresh: that guest gets its owner from its pool or from
`owner`.

The self-service templates in `examples/proxmox-templates/self-service`
write "owned by …" into the description of what they create, so with
`description: true` a requested guest is ingested with the team that
requested it as its owner.

Things to know: a tag cannot contain `:` or `/`, so it can only name a
group in the default namespace. The owner is not checked against the
catalog. And whoever may edit the tags or notes of a guest in Proxmox can
set its owner in the catalog.

### Ingesting only tagged guests

`vms` and `containers` also accept a list of tags instead of `true`. Then only
the virtual machines or containers that carry **at least one** of these tags
in Proxmox are ingested:

```yaml
catalog:
  providers:
    proxmox:
      nodes: true
      vms: [prod, staging] # VMs tagged "prod" or "staging"
      containers: [backstage] # containers tagged "backstage"
```

Tags are compared the way they appear on the entities, so upper and lower case
make no difference, and the tag `template` selects the templates. A guest
without tags is never selected by a list. `instances` and `nodes` only accept
`true` or `false`, as Proxmox has no tags for them.

A type that is switched off again disappears from the catalog with the next
refresh. When no type is enabled, the module does nothing and sends no request
to Proxmox.

### Connections

The module ingests from the Proxmox connections of your Backstage
configuration — the same ones the
[Proxmox Backend](../proxmox-backend/README.md#configuration) use:

```yaml
proxmox:
  connections:
    - title: Homelab
      baseUrl: https://pve.example.com:8006
      auth:
        - method: token
          tokenId: backstage@pve!catalog
          secret: ${PROXMOX_CATALOG_TOKEN_SECRET}
```

Every connection is ingested. Configure **one connection per cluster**: a
cluster that is configured through two of its nodes is ingested twice.

### Permissions and separate credentials

Reading the inventory needs no more than the built-in `PVEAuditor` role on
`/`. Credentials that may only see a part of the inventory are fine too: what
they see is what gets ingested.

This module runs as part of the `catalog` plugin, so `match.plugins` can keep
its credentials apart from the ones the actions use. Here, ingestion uses a
read-only token, and the actions a privileged one:

```yaml
proxmox:
  connections:
    - title: Homelab
      baseUrl: https://pve.example.com:8006
      auth:
        - method: token
          tokenId: backstage@pve!catalog
          secret: ${PROXMOX_CATALOG_TOKEN_SECRET}
          match:
            plugins: [catalog]
        - method: token
          tokenId: backstage@pve!actions
          secret: ${PROXMOX_ACTIONS_TOKEN_SECRET}
          match:
            plugins: [proxmox]
```

A connection or auth entry that sets `match.plugins` without `catalog` is not
used for ingestion. When a connection offers both, `token` auth is preferred
over `password`.

## Entities

Everything is ingested as a `Resource` in the `default` namespace.

| Proxmox object  | `spec.type`         | `metadata.name`      | `metadata.title`             |
| --------------- | ------------------- | -------------------- | ---------------------------- |
| Instance        | `proxmox-instance`  | `<instance>`         | Title of the connection      |
| Node            | `proxmox-node`      | `<instance>-<node>`  | Node name                    |
| Virtual machine | `proxmox-vm`        | `<instance>-<vm id>` | VM name, or `VM <vm id>`     |
| Container       | `proxmox-container` | `<instance>-<vm id>` | Container name, or `CT <id>` |

`<instance>` is the host and port of the connection, for example
`pve.example.com-8006`. A virtual machine or container keeps its entity name
when it is renamed or migrated to another node. Names that would be longer
than 63 characters are shortened and end in a hash.

Each entity also has:

- **Annotations** — `proxmox.com/instance` (host and port of the instance),
  `proxmox.com/node` (nodes and guests) and `proxmox.com/vmid` (guests).
- **A link** to the object in the Proxmox web interface.
- **Tags** — the tags of a virtual machine or container in Proxmox, converted
  to catalog tags (`Production` becomes `production`). Templates are ingested
  like other guests and carry the tag `template`.
- **A `dependsOn` relation** — guests depend on their node and nodes on their
  instance. A relation is only set when the parent type is enabled; without
  `nodes`, guests depend on the instance.

Power state, CPU and memory usage are deliberately not part of the entities.

![The ingested Proxmox entities in the catalog](../../docs/screenshots/catalog-resources.png)

![The entity page of an ingested virtual machine](../../docs/screenshots/catalog-entity-vm-overview.png)

## Failures

Each connection is refreshed on its own. When an instance cannot be read —
unreachable, or the credentials are rejected — an error naming the connection
is logged, its entities stay in the catalog as they were, and the other
connections are still refreshed.

## Removing a connection

The entities of a connection that is removed from the configuration are
deleted at the next backend start: the catalog removes the entities of entity
providers that no longer exist. That is the catalog's default behavior, and it
also applies when all four types are disabled. It is switched off by
`catalog.orphanProviderStrategy: keep`, in which case such entities stay until
they are deleted by hand.
