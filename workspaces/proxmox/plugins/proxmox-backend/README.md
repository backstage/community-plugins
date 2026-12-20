# Proxmox actions backend plugin

Registers Proxmox VE operations in the Backstage **actions registry**, under
the plugin id `proxmox`. Everything registered there is available from three
places at once:

- **software templates** — the scaffolder mirrors registry actions into its
  template action registry, so `action: proxmox:create-vm` works in any
  template;
- **MCP** — this backend already runs `plugin-mcp-actions-backend`;
- the **actions HTTP API**, at `/api/proxmox/.backstage/actions/v1/actions`.

One example template per action lives in `examples/proxmox-templates/`.

## Configuration

Proxmox instances are declared in the Backstage connection configuration: the
top-level `connections` array, with `type: proxmox`.

```yaml
connections:
  - type: proxmox
    title: Local dev Proxmox
    baseUrl: https://localhost:8006
    # Development instances only — see "TLS" below.
    skipTlsVerify: true
    auth:
      - method: token
        tokenId: root@pam!full-access
        secret: ${PROXMOX_TOKEN_SECRET}
```

Add `proxmox` to `backend.actions.pluginSources` so the scaffolder picks the
actions up:

```yaml
backend:
  actions:
    pluginSources:
      - proxmox
```

Entries of other connection types (`github`, `aws`, …) in the same array are
ignored, not rejected.

### The `proxmox.connections` fallback key

The exact same entries are also accepted under a plugin-owned key:

```yaml
proxmox:
  connections:
    - baseUrl: https://localhost:8006 # "type: proxmox" may be left out here
      auth:
        - method: token
          tokenId: root@pam!full-access
          secret: ${PROXMOX_TOKEN_SECRET}
```

Why both: Backstage's connections framework is experimental and its connection
type registry is **closed**. `@backstage/connections` ships 13 built-in types,
none of them `proxmox`; it does not export `createConnectionType`; and its
`buildConnectionsFromConfig` throws `Unrecognised connection type` for anything
else. Nothing in the released packages validates the whole `connections` array
today, so a `type: proxmox` entry is safe — but if a future Backstage version
starts validating it, that entry would fail at startup. Moving the same list
under `proxmox.connections` is then the one-line fix, and the fallback key is
unaffected by the framework either way.

When custom connection types become registerable upstream, the connection type
defined in `@backstage-community/plugin-proxmox-node` can be handed to the
framework and the local resolver deleted. The configuration above does not
change.

### Connection fields

| Field           | Required | Meaning                                                                                                                   |
| --------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `baseUrl`       | yes      | Absolute URL of the instance, including the port                                                                          |
| `title`         | no       | Name used to select this instance from an action. Defaults to `Proxmox VE`, qualified by host when several are configured |
| `match.plugins` | no       | Restricts the connection to the listed plugins                                                                            |
| `skipTlsVerify` | no       | Disables TLS certificate verification                                                                                     |
| `caFile`        | no       | PEM file with the CA that issued the instance certificate                                                                 |
| `auth`          | yes      | At least one auth entry                                                                                                   |

### Auth methods

`token` — an API token. This is the recommended method:

```yaml
auth:
  - method: token
    tokenId: svc-backstage@pve!readonly # user@realm!tokenName
    secret: ${PROXMOX_TOKEN_SECRET}
```

`password` — a user login. The plugin obtains a ticket, caches it until it
expires, and sends the CSRF prevention token on every write:

```yaml
auth:
  - method: password
    username: alice@pve # user@realm
    password: ${PROXMOX_PASSWORD}
```

When a connection configures both, actions prefer `token`.

**Use a scoped token, not `root@pam!full-access`.** Actions run against
Proxmox with whatever the connection is configured with, and Proxmox's own ACLs
are the real boundary — Backstage marks destructive actions so they are kept
out of dry runs, but it does not otherwise gate who may run them. Give the
service account exactly the privileges the actions you intend to use need. The
seeded `svc-backstage@pve!readonly` token in `pve8`/`pve9` is read-only on
purpose: `list-nodes` and `get-vm` work with it and every write is rejected
with 403.

### TLS

Certificates are verified by default. `skipTlsVerify: true` turns verification
off for one connection and logs a warning naming it; the `pve8`/`pve9` dev
instances need it because they present a self-signed certificate. Never set it
against a real Proxmox host — use `caFile` if the certificate comes from a
private CA.

Secrets never appear in action outputs, logs or error messages.

## Permissions

Everything the plugin reads from or changes in Proxmox happens with the
rights of the Proxmox connection, which are not the rights of whoever asks.
So every route and every action asks for Backstage permissions of the
caller first, and reads nothing from Proxmox before they are given.

All permissions are resource permissions of the type `proxmox-resource`, and
are exported by
[`@backstage-community/plugin-proxmox-common`](../proxmox-common). A policy
can allow or deny each, or allow it
[for some resources only](#permissions-for-some-resources-only).

### All permission keys

| Permission                      | Allows                                                                                                                      | Guards                                                                                                                                                                                                     | A decision with conditions                                                        |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `proxmox.inventory.read`        | Viewing the inventory: every instance, node, storage, pool and guest of all connections, addressed without a catalog entity | All `/inventory` routes, `/reports`, `/capacity`, `/maintenance`, the power route by address; `proxmox:list-nodes`, `proxmox:get-vm`, `proxmox:get-container` and the five actions that read the inventory | Filters every list to what matches; a single instance, node or guest has to match |
| `proxmox.entity.read`           | Seeing the Proxmox resource a catalog entity refers to: its status and complete configuration                               | All `/entities` routes, on top of read access to the entity in the catalog                                                                                                                                 | The resource of the entity has to match; a group of guests with every member      |
| `proxmox.usage.read`            | Reading the usage history: the figures behind the graphs                                                                    | All `…/usage` routes                                                                                                                                                                                       | Decided for the instance, node or guest; for a group, for every member            |
| `proxmox.guest.info.read`       | Reading what a guest reports about itself: IP addresses, host name, operating system                                        | All `…/guest-info` routes; `proxmox:wait-for-guest-addresses`                                                                                                                                              | Decided for the guest                                                             |
| `proxmox.guest.protection.read` | Reading the snapshots and backups of a guest                                                                                | All `…/protection` routes                                                                                                                                                                                  | Decided for the guest                                                             |
| `proxmox.health.read`           | Reading the health of an instance: quorum, high availability, Ceph, pending updates                                         | All `…/health` routes; `proxmox:get-health`                                                                                                                                                                | Decided for the instance                                                          |
| `proxmox.task.read`             | Reading the task history of a guest or node, and following tasks                                                            | All `…/tasks` routes; `proxmox:wait-for-tasks`                                                                                                                                                             | Decided for the guest or node; for `proxmox:wait-for-tasks` for the instance      |
| `proxmox.report.read`           | Reading the report: drift between Proxmox and the catalog, idle and unprotected guests                                      | `/reports`; `proxmox:get-report`                                                                                                                                                                           | The report is about what matches                                                  |
| `proxmox.capacity.read`         | Reading the capacity: what is promised to guests, and when storages run full                                                | `/capacity`; `proxmox:get-capacity`                                                                                                                                                                        | The capacity is about what matches                                                |
| `proxmox.maintenance.read`      | Reading what is pending on the nodes: updates, reboots, versions                                                            | `/maintenance`; `proxmox:get-maintenance`                                                                                                                                                                  | Lists the nodes that match                                                        |
| `proxmox.guest.power`           | Starting, shutting down, rebooting and stopping a guest                                                                     | All `…/power` routes; `proxmox:set-vm-power-state`, `proxmox:set-container-power-state`                                                                                                                    | Decided for the guest                                                             |
| `proxmox.guest.create`          | Creating and cloning guests                                                                                                 | `proxmox:create-vm`, `proxmox:clone-vm`, `proxmox:create-container`                                                                                                                                        | Decided for the node the guest is made on                                         |
| `proxmox.guest.update`          | Changing the configuration of a guest                                                                                       | `proxmox:update-vm-config`, `proxmox:update-container-config`                                                                                                                                              | Decided for the guest                                                             |
| `proxmox.guest.delete`          | Deleting a guest                                                                                                            | `proxmox:delete-vm`, `proxmox:delete-container`                                                                                                                                                            | Decided for the guest                                                             |
| `proxmox.guest.migrate`         | Moving guests to another node, and emptying a node                                                                          | `proxmox:migrate-vm`, `proxmox:migrate-container`, `proxmox:drain-node`                                                                                                                                    | Decided for the guest; for `proxmox:drain-node` for the node                      |
| `proxmox.pool.manage`           | Creating, changing and deleting resource pools                                                                              | `proxmox:create-pool`, `proxmox:update-pool`, `proxmox:delete-pool`                                                                                                                                        | Decided for the instance                                                          |

### What each route asks for

A route asks for everything it needs in one question to the permission
backend. The first permission says how the resource is reached, by catalog
entity or by address; the others say what is read about it.

| Routes                                                                                    | Permissions of the caller                                 |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `GET /entities/…/details`, `GET /entities/…/guests/:vmid/details`                         | `proxmox.entity.read`                                     |
| `GET /entities/…/usage`, `GET /entities/…/guests/:vmid/usage`                             | `proxmox.entity.read`, `proxmox.usage.read`               |
| `GET /entities/…/guest-info`, `GET /entities/…/guests/:vmid/guest-info`                   | `proxmox.entity.read`, `proxmox.guest.info.read`          |
| `GET /entities/…/protection`, `GET /entities/…/guests/:vmid/protection`                   | `proxmox.entity.read`, `proxmox.guest.protection.read`    |
| `GET /entities/…/tasks`, `GET /entities/…/guests/:vmid/tasks`                             | `proxmox.entity.read`, `proxmox.task.read`                |
| `GET /entities/…/health`                                                                  | `proxmox.entity.read`, `proxmox.health.read`              |
| `POST /entities/…/power`, `POST /entities/…/guests/:vmid/power`                           | `proxmox.guest.power`, `proxmox.entity.read`              |
| `GET /inventory`, `GET /inventory/pools`, `GET /inventory/os-templates`                   | `proxmox.inventory.read`                                  |
| `GET /inventory/instances/:instance`, `…/nodes/:node`, `…/guests/:vmid`                   | `proxmox.inventory.read`                                  |
| `GET /inventory/instances/:instance/usage`, `…/nodes/:node/usage`, `…/guests/:vmid/usage` | `proxmox.inventory.read`, `proxmox.usage.read`            |
| `GET /inventory/instances/:instance/guests/:vmid/guest-info`                              | `proxmox.inventory.read`, `proxmox.guest.info.read`       |
| `GET /inventory/instances/:instance/guests/:vmid/protection`                              | `proxmox.inventory.read`, `proxmox.guest.protection.read` |
| `GET /inventory/instances/:instance/guests/:vmid/tasks`, `…/nodes/:node/tasks`            | `proxmox.inventory.read`, `proxmox.task.read`             |
| `GET /inventory/instances/:instance/health`                                               | `proxmox.inventory.read`, `proxmox.health.read`           |
| `GET /reports`                                                                            | `proxmox.inventory.read`, `proxmox.report.read`           |
| `GET /capacity`                                                                           | `proxmox.inventory.read`, `proxmox.capacity.read`         |
| `GET /maintenance`                                                                        | `proxmox.inventory.read`, `proxmox.maintenance.read`      |
| `POST /instances/:instance/guests/:vmid/power`                                            | `proxmox.guest.power`, `proxmox.inventory.read`           |
| `GET /access`                                                                             | none; a signed-in user                                    |

Things to know:

- **A refusal names the permission** that is missing, as a not-allowed
  error (HTTP 403), before anything is asked of Proxmox.
- **Every route needs a signed-in user.** The routes below `/entities`
  also load the entity with the credentials of that user, so the catalog
  decides who may read the entity at all.
- **Several permissions are decided each by itself.** Someone may see the
  guests of an entity and the history of only those tagged `web`.
- **No policy, no limits.** Backstage allows every permission as long as no
  [permission policy](https://backstage.io/docs/permissions/overview) is
  installed. A policy that denies what it does not know has to allow these
  for the users who should see the Proxmox views: `proxmox.entity.read` and
  the read permissions next to it for whoever looks at catalog entities,
  `proxmox.inventory.read` and the ones for reports, capacity and
  maintenance for the platform team.
- **What runs without a caller** needs no permission: the health checks,
  the notifications to owners and the catalog entity provider act for the
  backend itself.
- **Whether a template may use an action at all** is a separate question,
  for the scaffolder's own
  [action permission](https://backstage.io/docs/features/software-templates/authorizing-scaffolder-template-details).

### What the user may do

```
GET /api/proxmox/access
```

says what the policy answers for every permission above, before any resource
is named:

```json
{
  "permissions": {
    "proxmox.inventory.read": "limited",
    "proxmox.entity.read": "allowed",
    "proxmox.report.read": "denied"
  }
}
```

`limited` means that the decision depends on the resource. The
[frontend plugin](../proxmox) reads this once per page and leaves out what
is `denied` instead of asking for it: a card, a tab, or the whole view with
a note that says which permission is missing. The answer names permissions
and nothing of Proxmox, so it needs none itself.

## Audit events

The backend acts on Proxmox with the rights of its connection, so Proxmox
itself only sees one API token. Who did what is written to the Backstage
[auditor](https://backstage.io/docs/backend-system/core-services/auditor),
with the plugin id `proxmox`. Where the events go is the configuration of the
auditor, not of this plugin.

Three things are recorded:

- **Every change**, through an action or the [Power API](#power-api). The
  event is created before the permission of the caller is checked and marked
  as succeeded or failed when the change ends, so a refused or failed attempt
  is recorded as well. If the event cannot be written, the change is not
  made.
- **Every refusal** by a permission, of reads too, on every route and action:
  a failed event that names the permission. A refused change fails the event
  of that change; a refused read writes `access-denied`.
- **Sensitive reads**, only when asked for (see below).

| Event              | Severity | Written by                                                                                                                                    |
| ------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `guest-create`     | medium   | `proxmox:create-vm`, `proxmox:clone-vm`, `proxmox:create-container`                                                                           |
| `guest-update`     | medium   | `proxmox:update-vm-config`, `proxmox:update-container-config`                                                                                 |
| `guest-power`      | medium   | `proxmox:set-vm-power-state`, `proxmox:set-container-power-state`, the three power routes                                                     |
| `guest-migrate`    | medium   | `proxmox:migrate-vm`, `proxmox:migrate-container`                                                                                             |
| `guest-delete`     | high     | `proxmox:delete-vm`, `proxmox:delete-container`                                                                                               |
| `node-drain`       | high     | `proxmox:drain-node`                                                                                                                          |
| `pool-create`      | medium   | `proxmox:create-pool`                                                                                                                         |
| `pool-update`      | medium   | `proxmox:update-pool`                                                                                                                         |
| `pool-delete`      | high     | `proxmox:delete-pool`                                                                                                                         |
| `access-denied`    | low      | Any route or reading action that refuses the caller                                                                                           |
| `guest-fetch`      | low      | The details of a guest with its configuration: the three details routes of a guest, `proxmox:get-vm`, `proxmox:get-container`. Off by default |
| `guest-info-fetch` | low      | What a guest reports about itself, with its addresses: the three `guest-info` routes, `proxmox:wait-for-guest-addresses`. Off by default      |
| `inventory-fetch`  | low      | `GET /inventory`, `proxmox:list-guests`. Off by default                                                                                       |

What an event carries in `meta`:

| Field                            | Is                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `actionId`                       | The action that ran, for example `proxmox:delete-vm`                                                   |
| `actor`                          | Who ran the action: the user entity reference, or `service:<subject>`. A route has the request instead |
| `permission`                     | The permission that refused the caller                                                                 |
| `route`                          | The route that refused the caller, for example `/inventory/instances/:instance/guests/:vmid/tasks`     |
| `entityRef`                      | The catalog entity a route was asked through                                                           |
| `connection`, `instance`         | The Proxmox instance, as far as the caller named it                                                    |
| `node`, `vmid`, `pool`, `poolid` | What the operation is about                                                                            |
| `sourceVmid`, `newVmid`, `name`  | Where a new guest comes from and what it is called                                                     |
| `target`, `targetNode`, `state`  | Where a guest moves, and the power state that was asked for                                            |
| `action`                         | The power action of a power route                                                                      |
| `taskId`                         | The Proxmox task of a change that succeeded, to find it in the task log of Proxmox                     |

An event never holds the input of an action as a whole, a configuration
value, or anything read from Proxmox: a configuration update can carry a
cloud-init user and SSH keys.

### Recording reads

Reads are not recorded unless the configuration asks for it. Then reading the
configuration of a guest, what a guest reports about itself, and the
inventory write an event of severity `low`:

```yaml
proxmox:
  audit:
    reads: true
    readsRepeatSeconds: 300 # the default; 0 records every read
```

The views of the frontend plugin read every few seconds. So that they do not
fill the log, the same read by the same caller is recorded once per
`readsRepeatSeconds`: a user who keeps the page of a guest open for an hour
leaves twelve events, not 720. What was recorded is remembered in memory by
each backend instance, so with several instances a read can be recorded once
by each. Refusals are always recorded.

Not recorded, also with `reads: true`: the usage history, snapshots and
backups, tasks, health, reports, capacity, maintenance, the lists of nodes,
pools and container templates, and what the backend reads by itself (the
catalog provider, notifications). A refusal of any of them still is.

## Actions

Every action takes an optional `connection` (a connection title, host or URL),
which may be left out when exactly one connection is configured, and reports
`connectionTitle` in its output. Write actions take `waitForCompletion`
(default `true`) and `timeoutSeconds` (default 300), and report the Proxmox
task id (`taskId`). The actions that create a guest also report `instance`,
the host and port of the Proxmox instance, which is what the
`proxmox.com/instance` annotation of a component takes.

| Action                              | Read-only | Destructive | Idempotent | What it does                                                         |
| ----------------------------------- | --------- | ----------- | ---------- | -------------------------------------------------------------------- |
| `proxmox:list-nodes`                | yes       | no          | yes        | Lists cluster nodes with status and usage                            |
| `proxmox:get-vm`                    | yes       | no          | yes        | Reads a VM's config and status                                       |
| `proxmox:get-container`             | yes       | no          | yes        | Reads a container's config and status                                |
| `proxmox:create-vm`                 | no        | no          | no         | Creates a QEMU VM, allocating a VMID if none is given                |
| `proxmox:clone-vm`                  | no        | no          | no         | Clones a VM or template to a new VM                                  |
| `proxmox:create-container`          | no        | no          | no         | Creates an LXC container from an OS template                         |
| `proxmox:update-vm-config`          | no        | no          | yes        | Applies the given config fields to a VM                              |
| `proxmox:update-container-config`   | no        | no          | yes        | Applies the given config fields to a container                       |
| `proxmox:set-vm-power-state`        | no        | **yes**     | no         | start / stop / shutdown / reboot / suspend / resume                  |
| `proxmox:set-container-power-state` | no        | **yes**     | no         | start / stop / shutdown / reboot                                     |
| `proxmox:delete-vm`                 | no        | **yes**     | no         | Removes a VM; with `expectedName` only the one with that name        |
| `proxmox:delete-container`          | no        | **yes**     | no         | Removes a container; with `expectedName` only the one with that name |
| `proxmox:create-pool`               | no        | no          | no         | Creates a resource pool                                              |
| `proxmox:update-pool`               | no        | no          | yes        | Changes a pool's comment and adds members                            |
| `proxmox:delete-pool`               | no        | **yes**     | no         | Removes a pool. Never deletes its members                            |
| `proxmox:wait-for-tasks`            | yes       | no          | yes        | Waits for a list of Proxmox tasks to finish                          |
| `proxmox:wait-for-guest-addresses`  | yes       | no          | yes        | Waits until a guest reports an IP address                            |
| `proxmox:migrate-vm`                | no        | **yes**     | no         | Migrates a VM to another node, online when it runs                   |
| `proxmox:migrate-container`         | no        | **yes**     | no         | Migrates a container to another node; a running one is restarted     |
| `proxmox:drain-node`                | no        | **yes**     | no         | Moves every running guest off a node                                 |
| `proxmox:list-guests`               | **yes**   | no          | **yes**    | Lists the guests the caller may see, with filters                    |
| `proxmox:get-report`                | **yes**   | no          | **yes**    | The findings of the report                                           |
| `proxmox:get-health`                | **yes**   | no          | **yes**    | Quorum, nodes, HA and Ceph of every instance                         |
| `proxmox:get-capacity`              | **yes**   | no          | **yes**    | What is there, what is promised to guests, when storages are full    |
| `proxmox:get-maintenance`           | **yes**   | no          | **yes**    | Versions, kernels that wait for a reboot, pending updates            |

VMs and containers have separate actions rather than one action that switches
on a kind, so each schema describes exactly one thing — a VM has `cores` and
`sockets`, a container has `swap` and a rootfs, and Proxmox offers `suspend`
and `resume` for VMs only.

Only the read-only actions support scaffolder dry runs; a template containing a
destructive step logs `Skipping because … does not support dry-run` instead of
executing it.

### Creating several resources at once

Every write action waits for its Proxmox task by default, so a template that
creates three VMs waits for each one before starting the next. To run them
concurrently, disable the wait and await the tasks together:

```yaml
steps:
  - id: create-first
    action: proxmox:create-vm
    input:
      node: pve
      name: web-01
      waitForCompletion: false # returns as soon as Proxmox accepts it

  - id: create-second
    action: proxmox:create-vm
    input:
      node: pve
      name: web-02
      waitForCompletion: false

  - id: wait
    action: proxmox:wait-for-tasks
    input:
      taskIds:
        - ${{ steps['create-first'].output.taskId }}
        - ${{ steps['create-second'].output.taskId }}
```

`proxmox:wait-for-tasks` fails the run unless every task exited `OK`, and names
**all** of the failures, not just the first. It reads each task's node from the
task id, so nothing but the ids the earlier steps returned is needed. An empty
list succeeds without doing anything, which is what keeps a template like this
dry-runnable — in a dry run the create steps are skipped and no task ids reach
the waiting step.

`examples/proxmox-templates/showcase/create-two-vms-and-wait.yaml` is this
pattern as a runnable template.

### Self-service: a guest for a component

`examples/proxmox-templates/self-service` has two templates to copy and adapt
for "I need a machine for my service":

| Template                  | What it does                                                                                                                                                                                               |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Request a virtual machine | Clones a template (`proxmox:clone-vm`), sets cores, memory, tags, user and SSH keys (`proxmox:update-vm-config`), starts it if asked, and can wait for its IP address (`proxmox:wait-for-guest-addresses`) |
| Request a container       | Creates a container from an OS template in the chosen size (`proxmox:create-container`)                                                                                                                    |

Both ask for the component the guest is for, its owner and a size (small,
medium, large; the numbers are expressions in the template, there to be
changed). The guest gets the name of the component, and a description in
Proxmox that says which component it belongs to, who owns it and who
requested it.

Both end by rendering `skeleton/catalog-info.yaml`: a component with the
annotations of the new guest, so that its Proxmox card and tab show it:

```yaml
metadata:
  annotations:
    proxmox.com/instance: ${{ steps['clone'].output.instance }}
    proxmox.com/vmid: '${{ steps['clone'].output.vmid }}'
```

The result links to the guest on the Proxmox page, which shows it at once,
and repeats the annotations.

**What you have to add.** Publishing the component to a repository and
registering it in the catalog depends on your source control system, so the
templates carry these two steps (`publish:*`, `catalog:register`) as a
commented block. Without them a run creates the guest and shows the rendered
`catalog-info.yaml` in its log. The parameters of the last page (connection,
node, template, storage, pool) are what a platform team usually fixes in the
steps instead of asking for.

**The last page picks from Proxmox.** Connection, node, the template to
clone, the container template, the storage and the pool are
[form fields of the frontend plugin](../proxmox/README.md#form-fields-for-templates)
that offer what there is: the node of the chosen connection, the templates
and storages of the chosen node. They need the frontend plugin in the app,
and `proxmox.inventory.read` of the user; a user without it gets a text
field instead.

A step that fails after the guest was created leaves the guest in Proxmox;
the log of the run names its VMID.

### Self-service: resizing and retiring a guest

The same directory has four templates for what comes after the request:

| Template                 | What it does                                                                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Resize a virtual machine | Gives a VM the cores and memory of another size (`proxmox:update-vm-config`); a running VM takes them at its next restart, unless hotplug |
| Resize a container       | Gives a container the cores and memory of another size (`proxmox:update-container-config`), at once                                       |
| Retire a virtual machine | Stops and deletes a VM with its disks, backup jobs and HA configuration (`proxmox:delete-vm`)                                             |
| Retire a container       | The same for a container (`proxmox:delete-container`)                                                                                     |

They let the user pick the guest from those of all connections
(`ui:field: ProxmoxVmPicker` and `ProxmoxContainerPicker`, of the type
`object`): the pick is the whole address, and the steps take its
`connection`, `node` and `vmid`. The sizes are those of the request
templates, and like them expressions in the template. Disks are not
resized: Proxmox can only grow them, through another endpoint.

Retiring is tied to the **name** that came with the pick: the delete
actions take it as `expectedName` and refuse a guest that is called
something else, before anything is stopped — VMIDs are reused, and between
the pick and the run the VMID may have become somebody else's machine. And
it asks for a **confirmation** that the form only accepts checked; a
request through the API without it runs nothing. Backups that exist are kept. A guest that was ingested into the
catalog disappears from it with the next run of the entity provider; a
component that names the guest in its annotations has to be cleaned up by
hand, and the [reports](#reports-api) list it until then.

The forms can be opened filled in, for example from a link next to a guest:
`/create/templates/default/proxmox-resize-vm?formData={"vm":{"connection":"Homelab","node":"pve","vmid":101,"name":"web-01"}}`.

### Access through cloud-init

`proxmox:update-vm-config` sets the cloud-init options of a virtual machine
along with its size:

| Input                        | What it sets                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------- |
| `ciuser`                     | The user to set up, instead of the default user of the image                 |
| `sshKeys`                    | Public SSH keys of that user, one per line. The action encodes them          |
| `ipconfig0`                  | Network of the first interface: `ip=dhcp`, or `ip=10.0.0.5/24,gw=10.0.0.1`   |
| `nameserver`, `searchdomain` | DNS                                                                          |
| `agent`                      | Whether the QEMU guest agent option is on (not cloud-init, but needed below) |

"Request a virtual machine" asks for user, keys and network on a page of
its own, all optional, and applies them to the clone. A line of `sshKeys`
that is not a public key fails the step before anything is sent, so a
private key pasted by mistake does not reach Proxmox. There is no input for
a password, on purpose: see [No secrets in action inputs](#no-secrets-in-action-inputs).

`proxmox:wait-for-guest-addresses` waits until a guest reports an address
that is neither loopback nor link-local, asking every five seconds up to
`timeoutSeconds` (default 300), and returns `ipAddress` (IPv4 when there is
one) and `ipAddresses`. A virtual machine is asked through the QEMU guest
agent, a container (`type: container`) directly. The request template runs
it when the requester starts the machine and ticks "Wait for its IP
address", and shows the address in its result.

**What the Proxmox template has to bring.** None of this is checked:

- a cloud-init drive (`qm set <vmid> --ide2 <storage>:cloudinit`) and an
  image that runs cloud-init, or Proxmox stores the settings and nothing
  reads them;
- for the address, the QEMU guest agent installed in the image and enabled
  in the options (`qm set <vmid> --agent 1`). Without it the waiting step
  fails after its timeout. The virtual machine exists all the same.

### Emptying a node

`proxmox:drain-node` moves every running virtual machine and container off
a node, for example before it is rebooted into a new kernel (the
"Maintenance" tab of the Proxmox page says which nodes wait for that):

```yaml
- id: drain
  action: proxmox:drain-node
  input:
    node: pve1
    # target: pve2          # everything to one node
    # includeStopped: true  # stopped guests too
    # withLocalDisks: true  # VMs with disks on local storage
```

- Guests are moved one after the other, and each move is awaited
  (`timeoutSeconds`, default 1800, is per guest).
- Without `target`, each guest goes to the online node with the most free
  memory, counting what was already sent there. That is a placement hint,
  not a scheduler: it knows nothing of CPU, storage or HA groups.
- A virtual machine that runs is migrated online. A container that runs is
  stopped, moved and started again — Proxmox cannot move it otherwise.
- A guest that cannot be moved does not stop the others. The action then
  fails and names what stayed, so that a second run picks up exactly those.
- Templates stay, and so do stopped guests unless `includeStopped` is set.

`proxmox:migrate-vm` and `proxmox:migrate-container` move a single guest to
a `target` node. All three need `VM.Migrate` on the guests, are marked
destructive, and are therefore skipped by a dry run. The plugin does not
install updates, reboot nodes or move guests back.

### Reading the inventory, for agents and templates

Five actions answer from what the Proxmox page shows. They are what an
agent that reaches the actions through MCP needs to look before it acts:

| Action                    | Answers                                                                                                                                                                 |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `proxmox:list-guests`     | The virtual machines and containers, narrowed by `status`, `guestType` (`vm` or `container`), `node`, `pool`, `tag` and `name` (a part of the name, or the id) together |
| `proxmox:get-report`      | The findings of the [report](#reports-api), all or of some `kinds`, with the number of findings of every kind                                                           |
| `proxmox:get-health`      | The [health](#health-api) of every instance; one that cannot be read is listed with its `error`                                                                         |
| `proxmox:get-capacity`    | The [capacity](#capacity-api) of instances, nodes and storages; it reads a month of history per storage, so it is not for loops                                         |
| `proxmox:get-maintenance` | What is [pending](#maintenance-api) on the nodes: versions, a kernel that waits for a reboot, updates, and the guests that would have to move                           |

They follow other rules than the actions above:

- **They ask all instances.** `connection` is a filter here; left out,
  every configured instance is asked, and `connectionTitle` names them all.
- **They require `proxmox.inventory.read` of whoever invokes them**, like
  the endpoints they correspond to, and all but `list-guests` the
  permission of what they read on top: `proxmox.report.read`,
  `proxmox.health.read`, `proxmox.capacity.read` or
  `proxmox.maintenance.read`. With
  a [conditional decision](#permissions-for-some-resources-only) they
  answer about what all of their permissions cover and say so with
  `limited: true`. Health is
  about an instance as a whole, so it is given for the instances the
  decision covers as such. A scaffolder task runs with the credentials of
  the user who started it. A backend that invokes the actions with its own
  service credentials is allowed by the permission framework, and sees
  everything.
- `list-guests` leaves out templates unless `includeTemplates` is set, and
  lists 200 guests at most (`limit`, up to 1000); `total` says how many
  match. It has no usage figures: ask `proxmox:get-vm` or
  `proxmox:get-container` for one guest.

### Proxmox tasks

Proxmox answers write requests with a task id (UPID) rather than a result, so
these actions poll `/nodes/{node}/tasks/{upid}/status` until the task stops and
fail unless its exit status is `OK`. A failed Proxmox job is therefore a failed
template step, not a step that reports success. On timeout the action fails but
still reports the task id so the job can be followed in Proxmox. Set
`waitForCompletion: false` to return as soon as Proxmox accepts the request.

### Permissions of the actions

An action acts with the rights of the Proxmox connection, which are not the
rights of whoever invokes it. So every action requires a Backstage
permission of the caller — the user who started the template, or the caller
of an agent — and asks for it before Proxmox is asked anything:

| Permission                | Actions                                                                 | A decision with conditions is decided for |
| ------------------------- | ----------------------------------------------------------------------- | ----------------------------------------- |
| `proxmox.inventory.read`  | `proxmox:list-nodes`; `proxmox:get-vm`, `proxmox:get-container`         | the instance; the guest                   |
| `proxmox.task.read`       | `proxmox:wait-for-tasks`                                                | the instance                              |
| `proxmox.guest.info.read` | `proxmox:wait-for-guest-addresses`                                      | the guest                                 |
| `proxmox.guest.create`    | `proxmox:create-vm`, `proxmox:clone-vm`, `proxmox:create-container`     | the node the guest is made on             |
| `proxmox.guest.update`    | `proxmox:update-vm-config`, `proxmox:update-container-config`           | the guest                                 |
| `proxmox.guest.power`     | `proxmox:set-vm-power-state`, `proxmox:set-container-power-state`       | the guest                                 |
| `proxmox.guest.delete`    | `proxmox:delete-vm`, `proxmox:delete-container`                         | the guest                                 |
| `proxmox.guest.migrate`   | `proxmox:migrate-vm`, `proxmox:migrate-container`; `proxmox:drain-node` | the guest; the node                       |
| `proxmox.pool.manage`     | `proxmox:create-pool`, `proxmox:update-pool`, `proxmox:delete-pool`     | the instance                              |

- A caller without the permission gets a not-allowed error that names it.
- The five actions that
  [read the inventory](#reading-the-inventory-for-agents-and-templates)
  require `proxmox.inventory.read`, and all but `proxmox:list-guests` a
  permission of their own on top: `proxmox.report.read`,
  `proxmox.health.read`, `proxmox.capacity.read` and
  `proxmox.maintenance.read`.
- A template that creates a guest and waits for it needs
  `proxmox.guest.create`, `proxmox.task.read` when it waits for tasks
  itself, and `proxmox.guest.info.read` when it waits for the addresses.
- A policy can answer with the
  [conditions](#permissions-for-some-resources-only) of the inventory: "may
  delete the guests tagged `dev`", "may create on the instance
  `lab.example.com:8006`". A node and an instance have no tags and no pool,
  so a condition on those never covers creating, draining or pools; a guest
  that does not exist is covered by nothing.
- `proxmox.guest.power` is the permission of the [Power API](#power-api):
  who may start and stop a guest on the Proxmox page may do so through the
  actions, and nobody else.
- All permissions, and what else they guard, are listed under
  [Permissions](#permissions).

### No secrets in action inputs

No action declares a `secrets` schema: the scaffolder invokes registry actions
with `{ id, input, credentials }` only, so an action requiring secrets cannot
be driven from a template. Credentials come from configuration instead, which
also keeps them out of task inputs and logs.

## Entity details API

The plugin also serves the data behind the entity views of the
[frontend plugin](../proxmox):

```
GET /api/proxmox/entities/:kind/:namespace/:name/details
```

It returns the current status, resource usage and complete configuration of
the Proxmox object a catalog entity refers to. Which object that is follows
from the entity's annotations:

| Annotations on the entity                        | Details returned for                                              |
| ------------------------------------------------ | ----------------------------------------------------------------- |
| `proxmox.com/vmid`                               | that virtual machine or container, wherever it runs today         |
| `proxmox.com/vmid` with several ids              | a group: these guests and what they use together                  |
| `proxmox.com/tag`, `proxmox.com/pool`, no `vmid` | a group: the guests that have one of the tags and are in the pool |
| `proxmox.com/node`, no `vmid`                    | that node and its guests                                          |
| `proxmox.com/instance` only                      | the instance: version, nodes and guest counts                     |
| `proxmox.com/instance` next to the above         | selects the connection, by host and port or by title              |

`proxmox.com/instance` may be left out when exactly one connection is
configured. The [catalog module](../catalog-backend-module-proxmox) writes
these annotations on the entities it ingests; any other entity can carry them
too.

For an entity that refers to a group (type `guests`), two more routes serve
one of its guests, in the form of an entity that names that guest alone:

```
GET /api/proxmox/entities/:kind/:namespace/:name/guests/:vmid/details
GET /api/proxmox/entities/:kind/:namespace/:name/guests/:vmid/usage
```

They answer only for a guest that belongs to the group at that moment, and
with "not found" for every other id, so an entity gives access to its own
guests and to no others. Members of a tag or pool group are worked out on
every request from one `GET /cluster/resources`; templates are not selected,
and ids named in a list that do not exist are returned as `missing`.

Things to know:

- **Access needs the catalog and a permission.** The route needs a
  signed-in user with the `proxmox.entity.read` permission and loads the
  entity with that user's credentials. Whoever has the permission and may
  read the entity may read the details of its Proxmox object, including the
  complete guest configuration; nobody else can. Under a
  [conditional decision](#permissions-for-some-resources-only) the object
  has to match, and a group of guests with every member. There is no way to
  ask for a Proxmox object directly through this route.
- **It only reads.** It uses the connection offered to the `proxmox` plugin,
  the same one as the actions, but sends nothing but `GET` requests. For this
  API alone the Proxmox privileges `VM.Audit` and `Sys.Audit` are enough.
- **Nothing is cached.** Each call issues up to three requests to Proxmox.
- A running guest and a node that is not offline carry a `consoleUrl`, the
  address that opens their console or shell in the Proxmox web interface. It
  is built from the connection's `baseUrl`; if users reach Proxmox under
  another address than the backend does, the link will not work for them.
- Failures use the same error mapping as the actions and never contain secrets.

## Inventory API

The Proxmox page of the [frontend plugin](../proxmox) looks across all
connections at once, and at everything in them, whether the catalog knows it
or not:

```
GET /api/proxmox/inventory
GET /api/proxmox/inventory/instances/:instance
GET /api/proxmox/inventory/instances/:instance/nodes/:node
GET /api/proxmox/inventory/instances/:instance/guests/:vmid
```

`:instance` is the host and port of a connection, for example
`pve.example.com:8006`.

- `/inventory` returns every connection with its version, cluster name,
  counts and the CPU, memory and storage usage of its nodes taken together, and
  flat lists of all nodes, of all storages and of all virtual machines and
  containers. A shared storage is listed once, with all nodes that report it. A connection that cannot be read is listed with the reason
  instead of failing the request, so one broken instance does not hide the
  others.
- The other routes return the same details as the
  [entity details API](#entity-details-api), for any instance, node or guest.
- Every entry lists the catalog entities that refer to it through the
  `proxmox.com/` annotations (`entityRefs`), limited to entities the caller
  may read. Guests also list the owners of those entities (`ownerRefs`):
  what the catalog resolved as `ownedBy`, each once.
- Like the entity details API it only sends `GET` requests to Proxmox and
  uses the connection offered to the `proxmox` plugin. One read issues up to
  four requests per connection.
- **What was read from Proxmox is shared for a moment:** 10 seconds by
  default, per connection, between everybody who asks, and requests that
  arrive during a read wait for it instead of starting another. Twenty open
  pages cost Proxmox what one does. The reports, the capacity and
  maintenance views, the notifications and `proxmox:list-guests` are made
  from the same read. What a caller may see — the permission decision, the
  catalog entities — is still decided per request, and a read that failed is
  not kept.

  ```yaml
  proxmox:
    inventory:
      cacheSeconds: 10 # 0 reads from Proxmox on every request
  ```

  A change made through Backstage shows at once: a power action of this
  plugin and every `proxmox:` action make the backend forget what it kept.
  A change made in Proxmox itself shows up to that many seconds later in
  the lists; `GET /inventory?fresh=true` reads now, which is what the
  refresh button of the Proxmox page does. The details of a single
  instance, node or guest are never kept. It is kept in the memory of each
  backend instance.

A node that the cluster lists without figures — where the cluster does not
know its state, or the token may not see it there — is asked for its own
status (`/nodes/<node>/status`, six nodes at a time), as the page of the
node does, so that the lists and the overview show its CPU, memory, root
filesystem and uptime. A node whose status the cluster does not know and
that answers is reported as `online`, here, on its page and in the health
of its instance; one that does not answer stays `unknown`. A node that
reports figures and a status, or is offline, is not asked.

### Pools and container templates

Two lists that forms choose from, and that the inventory does not have.
Both require `proxmox.inventory.read`, only read, and are kept and forgotten
as the inventory is (`proxmox.inventory.cacheSeconds`).

| Route                         | Lists                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------- |
| `GET /inventory/pools`        | The resource pools of all connections                                         |
| `GET /inventory/os-templates` | The container templates on the storages of all connections that hold `vztmpl` |

```json
{
  "pools": [
    {
      "connectionTitle": "Homelab",
      "instance": "pve.example.com:8006",
      "pool": "team-a",
      "comment": "The A team"
    }
  ],
  "unavailable": []
}
```

```json
{
  "templates": [
    {
      "connectionTitle": "Homelab",
      "instance": "pve.example.com:8006",
      "storage": "local",
      "nodes": ["pve1"],
      "volid": "local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst",
      "name": "debian-12-standard_12.7-1_amd64.tar.zst",
      "size": 132120576
    }
  ],
  "unavailable": []
}
```

- `volid` is what `proxmox:create-container` takes as `ostemplate`. A
  template can be used on the `nodes` that have its storage.
- Every storage that holds templates is asked once, on a node that is
  online; a shared storage once for all its nodes.
- What cannot be read is named in `unavailable` — a connection, or a
  connection and a `storage` — with the error, and the rest is listed.
- The token of a connection needs `Pool.Audit` to see a pool and
  `Datastore.Audit` to see the content of a storage; Proxmox leaves out
  what it may not see.
- With a [conditional decision](#permissions-for-some-resources-only) the
  lists have `limited: true`. A pool is decided as a resource of the kind
  `pool`, which `isInPool` matches by its id; a template as its storage.

### Usage history

The graphs of the frontend plugin are filled from the usage Proxmox itself
records. It is served for the last hour, or for a longer timeframe, at the
resolution Proxmox keeps it, next to each details route:

```
GET /api/proxmox/entities/:kind/:namespace/:name/usage
GET /api/proxmox/entities/:kind/:namespace/:name/guests/:vmid/usage
GET /api/proxmox/inventory/instances/:instance/usage
GET /api/proxmox/inventory/instances/:instance/nodes/:node/usage
GET /api/proxmox/inventory/instances/:instance/guests/:vmid/usage
```

- A point carries what Proxmox recorded: CPU, memory, disk, network and disk
  I/O rates for a virtual machine or container; CPU, I/O wait, load, memory,
  swap, root filesystem and network rates for a node. Figures that were not
  recorded are absent, not zero — a stopped guest has only its totals.
- The history of an instance adds up its nodes, with CPU figures weighted by
  the CPUs of each node. Nodes without a history are listed in `missingNodes`.
- The history of a group of guests adds up its members the same way. It
  costs one request per member, at most eight at a time; members without a
  history are listed in `missingGuests`.
- Access is that of the details next to it, and `proxmox.usage.read` on
  top: with `proxmox.entity.read` for the entity routes, with
  `proxmox.inventory.read` for the inventory routes.
- `?timeframe=` chooses `hour` (the default), `day`, `week`, `month` or
  `year`; anything else is rejected. Proxmox keeps about 70 averaged points
  for each: one a minute for the hour, every 30 minutes for the day, every
  3 hours for the week, every 12 hours for the month and one a week for the
  year. The response states the `timeframe` it covers.
- One request costs two requests to Proxmox, or one per node plus one for an
  instance. Nothing is cached.

### Permission

Because the inventory gives a deep look into Proxmox, it is guarded by a
permission of its own, `proxmox.inventory.read`. It guards every route that
addresses Proxmox without a catalog entity; what else a route asks for, and
all other permissions, are listed under [Permissions](#permissions).

Backstage allows every permission as long as no
[permission policy](https://backstage.io/docs/permissions/overview) is
installed, so without one every signed-in user can read the inventory. With a
policy, allow it for the users who should see the Proxmox page:

```ts
import { proxmoxInventoryReadPermission } from '@backstage-community/plugin-proxmox-common';
import { isPermission } from '@backstage/plugin-permission-common';

// inside PermissionPolicy.handle(request, user)
if (isPermission(request.permission, proxmoxInventoryReadPermission)) {
  return {
    result: user?.info.ownershipEntityRefs.includes('group:default/infra')
      ? AuthorizeResult.ALLOW
      : AuthorizeResult.DENY,
  };
}
```

### Permissions for some resources only

All permissions are decided per resource, so a policy can also answer with
conditions: this user may see, or start and stop, or delete, the resources
that match.
The rules come from
[`@backstage-community/plugin-proxmox-node`](../proxmox-node):

| Condition                                     | Rule          | Matches                                                                          |
| --------------------------------------------- | ------------- | -------------------------------------------------------------------------------- |
| `proxmoxConditions.isInstance({ instances })` | `IS_INSTANCE` | Everything of the given instances, named by host and port                        |
| `proxmoxConditions.isInPool({ pools })`       | `IS_IN_POOL`  | The guests in one of the given resource pools, and those pools                   |
| `proxmoxConditions.hasTag({ tags })`          | `HAS_TAG`     | The guests with at least one of the given tags, without regard to case           |
| `proxmoxConditions.isKind({ kinds })`         | `IS_KIND`     | The resources of the given kinds: `instance`, `node`, `storage`, `guest`, `pool` |

```ts
import { PROXMOX_RESOURCE_TYPE } from '@backstage-community/plugin-proxmox-common';
import {
  createProxmoxConditionalDecision,
  proxmoxConditions,
} from '@backstage-community/plugin-proxmox-node';
import { isResourcePermission } from '@backstage/plugin-permission-common';

// inside PermissionPolicy.handle(request, user)
if (isResourcePermission(request.permission, PROXMOX_RESOURCE_TYPE)) {
  if (user?.info.ownershipEntityRefs.includes('group:default/infra')) {
    return { result: AuthorizeResult.ALLOW };
  }
  // Team A sees its pool and the instances and nodes around it, and may
  // start and stop the guests of the pool.
  return createProxmoxConditionalDecision(request.permission, {
    anyOf: [
      proxmoxConditions.isInPool({ pools: ['team-a'] }),
      ...(request.permission.attributes.action === 'read'
        ? [proxmoxConditions.isKind({ kinds: ['instance', 'node'] })]
        : []),
    ],
  });
}
```

What a conditional decision means:

- **The inventory** lists the instances, nodes, storages and guests that
  match, and says that it is `limited`. Only guests have a pool and tags, so
  "in the pool team-a" alone lists guests and nothing else; add `isKind` for
  what should be visible around them.
- **A route for a single instance, node or guest** answers only when that
  resource matches, and with "not allowed" otherwise. A guest that does not
  exist is refused the same way, so the answer does not tell which ids exist.
- **A power request** is served only for a guest that matches, however the
  guest is addressed. By instance and id the guest also has to match the
  decision for `proxmox.inventory.read`.
- **An instance that is visible shows its totals**: the number of guests and
  the usage of the whole instance, also to someone who sees only some of its
  guests. Leave instances out if that is too much.
- **What is read through an entity** is decided by `proxmox.entity.read`,
  not by the permission for the inventory: the Proxmox resource of the
  entity has to match, and a group of guests has to match with every
  member. A guest of a group that matches can still be opened by itself.
- **What is read on top** — usage history, guest information, snapshots
  and backups, tasks, health — has a permission of its own, which is
  decided by itself for the same resource. Reports, capacity and
  maintenance are about what both their permission and
  `proxmox.inventory.read` cover.
- **Cost.** A plain allow or deny costs nothing extra. With conditions, each
  request about a single guest reads the resource list of its instance once
  more, for the pool and tags of the guest.
- Resource references, for permission checks from a frontend, are
  `guest:<host>:<port>/<vmid>`, `node:<host>:<port>/<node>` and
  `instance:<host>:<port>`; `stringifyProxmoxResourceRef` from the common
  package writes them.

## Reports API

`GET /api/proxmox/reports` points out where Proxmox and the catalog have
drifted apart, and which guests hold resources they do not use. It only
reads, and needs the `proxmox.inventory.read` and `proxmox.report.read`
permissions; under a
[conditional decision](#permissions-for-some-resources-only) the report is
about the part of the inventory that both cover, and says so with
`limited: true`.

```json
{
  "generatedAt": "2026-12-19T10:00:00.000Z",
  "findings": [
    {
      "kind": "oversized",
      "message": "This virtual machine used on average 3 % of its 8 CPUs over the last week.",
      "connectionTitle": "Homelab",
      "instance": "pve.example.com:8006",
      "guest": {
        "type": "vm",
        "vmid": 101,
        "name": "web-01",
        "node": "pve1",
        "status": "running",
        "tags": []
      },
      "oversized": ["cpu"],
      "cpus": 8,
      "cpu": 0.03,
      "memory": { "used": 10307921510, "total": 17179869184 }
    }
  ],
  "warnings": []
}
```

| Kind                | What is reported                                                                                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no-entity`         | A guest that no catalog entity refers to, neither by its id nor through a tag or pool.                                                                                                      |
| `missing-target`    | An entity whose `proxmox.com/` annotations name an instance that is not configured, a node or guest that does not exist, a tag or pool that selects no guest, or that cannot be understood. |
| `stopped-with-disk` | A stopped guest that has disk space allocated, with the size (`diskSize`).                                                                                                                  |
| `oversized`         | A guest with an uptime of a week or more that used, on average over that week, less than 10 % of its CPUs (with two or more) or less than 30 % of its memory (with 2 GiB or more).          |
| `no-backup-job`     | A guest that no backup job covers.                                                                                                                                                          |
| `stale-backup`      | A guest whose newest good backup is more than eight days old (with its time, `lastBackup`), or that has none. A backup whose verification failed does not count.                            |

Templates are never reported. What could not be checked is said in
`warnings` instead of being guessed: an instance that did not answer (its
entities are not called missing), a catalog that could not be asked, a token
that may not read the backup coverage, a backup storage that did not answer
(no guest of that instance is then called without a recent backup), a usage
history that could not be read.

**Backups** are looked for in every backup storage that the nodes of an
instance can see, leaving out nodes that are offline. When no node can be
asked, no guest is reported. A Proxmox Backup Server counts when it is attached to
Proxmox VE as a storage; one that is not is invisible here. Backups are
matched to guests by their id within the instance, so a new guest that
reuses the id of a deleted one inherits its backups, and a backup storage
shared between clusters with the same ids mixes them up. Reading the
storages needs `Datastore.Audit`, which `PVEAuditor` has.

A report costs what the inventory costs, plus one usage-history read per
guest that has been running for a week, six at a time, plus one read per
node and one per backup storage (a shared storage once). The thresholds are
fixed. The memory of a virtual machine without ballooning reads as mostly
used, so such a machine is not reported for memory.

## Maintenance API

What is pending on the nodes:

```
GET /api/proxmox/maintenance
```

```json
{
  "generatedAt": "2026-12-19T10:00:00.000Z",
  "nodes": [
    {
      "connectionTitle": "Homelab",
      "instance": "pve.example.com:8006",
      "node": "pve1",
      "status": "online",
      "version": "8.4.1",
      "uptime": 3456000,
      "runningKernel": "6.8.12-4-pve",
      "newerKernel": "6.8.12-10-pve",
      "pendingUpdates": 12,
      "guests": 3,
      "runningGuests": 2
    }
  ],
  "warnings": []
}
```

- `newerKernel` is set when the newest installed kernel package is newer
  than the kernel the node runs: the node waits for a reboot. Proxmox has
  no flag for that, so it is derived from the package list; a node that
  lists no kernel packages is never said to wait.
- `pendingUpdates` is as of the last time the node refreshed its package
  lists (`apt update`); the plugin does not refresh them.
- `guests` and `runningGuests` count every guest of the node, templates
  excepted: what has to move before a reboot.

Each node is asked three things, six nodes at a time; a node that is
offline is not asked. What a node would not say is left out and named in
`warnings`. Version, kernel and packages need `Sys.Audit`, which
`PVEAuditor` has. **The pending updates need `Sys.Modify` in Proxmox VE 8**,
which a read-only token does not have: they are then left out with one
warning, and the rest is still shown. The endpoint requires
`proxmox.inventory.read` and `proxmox.maintenance.read`, and lists the
nodes that conditional decisions for both cover.

## Capacity API

How much of each node is promised to its guests, and when the storages run
full:

```
GET /api/proxmox/capacity
```

```json
{
  "generatedAt": "2026-12-19T10:00:00.000Z",
  "instances": [
    {
      "connectionTitle": "Homelab",
      "instance": "pve.example.com:8006",
      "nodeCount": 2,
      "cpus": 24,
      "...": "the figures of a node, summed up"
    }
  ],
  "nodes": [
    {
      "connectionTitle": "Homelab",
      "instance": "pve.example.com:8006",
      "node": "pve1",
      "status": "online",
      "cpus": 8,
      "cpu": 0.5,
      "memory": { "used": 42949672960, "total": 68719476736 },
      "guests": 4,
      "runningGuests": 3,
      "assignedCpus": 12,
      "assignedMemory": 51539607552,
      "configuredCpus": 14,
      "configuredMemory": 60129542144
    }
  ],
  "storages": [
    {
      "connectionTitle": "Homelab",
      "instance": "pve.example.com:8006",
      "storage": "local",
      "nodes": ["pve1"],
      "shared": false,
      "type": "dir",
      "usage": { "used": 75161927680, "total": 107374182400 },
      "growthPerDay": 1073741824,
      "fullAt": 1800266400
    }
  ],
  "warnings": []
}
```

- **Assigned** is what the running guests of a node have been given;
  **configured** is what all its guests have, running or not. Templates do
  not count. The API answers with sums; a ratio such as "12 CPUs on 8" is
  for the reader to make.
- `growthPerDay` is the trend of the usage Proxmox recorded over the last
  month, in bytes per day, negative when the storage emptied. It is left out
  when less than three days are recorded. `fullAt` is when the storage is
  full at that rate, in seconds since the epoch, and left out when it does
  not grow.
- The forecast is a straight line through a month. Thin provisioning, and
  several storages on one pool, make it optimistic; a one-off copy job
  makes it pessimistic.

The endpoint requires `proxmox.inventory.read` and `proxmox.capacity.read`.
With a conditional decision for either
it lists the instances, nodes and storages both cover and is marked
`limited`; the figures of a node are always about all its guests, as sums
over a part of them would be wrong, and sums reveal no guest. It costs what
the inventory costs plus a month of history per storage, six at a time, a
shared storage once. What could not be read is said in `warnings`.

## Guest information API

What a running guest reports from the inside — its network interfaces with
their IP addresses and, for a virtual machine, hostname, operating system and
kernel — is read apart from the details, because it takes as long as the guest
takes to answer:

```
GET /api/proxmox/entities/:kind/:namespace/:name/guest-info
GET /api/proxmox/entities/:kind/:namespace/:name/guests/:vmid/guest-info
GET /api/proxmox/inventory/instances/:instance/guests/:vmid/guest-info
```

Each route has the access rules of the details route next to it —
`proxmox.entity.read` and catalog access for an entity, membership for a
guest of a group, `proxmox.inventory.read` for an address — and needs
`proxmox.guest.info.read` on top. All of them only read.

- **Containers** are answered by Proxmox itself
  (`/nodes/{node}/lxc/{vmid}/interfaces`).
- **Virtual machines** are answered by the QEMU guest agent
  (`network-get-interfaces`, `get-osinfo`, `get-host-name`), which must be
  installed in the guest and enabled in its options.
- **Proxmox privileges.** Asking the agent needs `VM.GuestAgent.Audit` on
  Proxmox VE 9 and `VM.Monitor` on Proxmox VE 8; `VM.Audit` is enough for
  containers.
- When there is nothing to report, the response is still successful. It has no
  interfaces and an `unavailable` object with a `message` and one of the
  reasons `stopped`, `agent-disabled`, `agent-unreachable` or `not-permitted`.
  A guest that is not running, or whose agent is not enabled, is not asked.
- The addresses show the network layout of the guest, as the configuration
  in the details already does. Deny `proxmox.guest.info.read` to keep them
  from someone who may see the rest.

## Protection API

The snapshots and backups of a guest, and whether a backup job covers it:

```
GET /api/proxmox/entities/:kind/:namespace/:name/protection
GET /api/proxmox/entities/:kind/:namespace/:name/guests/:vmid/protection
GET /api/proxmox/inventory/instances/:instance/guests/:vmid/protection
```

Each route has the access rules of the details route next to it and needs
`proxmox.guest.protection.read` on top; all of them only read. The response
has:

- `snapshots`, newest first, without the entry Proxmox adds for the current
  state;
- `backups`, the archives of the guest in the enabled and active backup
  storages of the node the guest is on, newest first. Archives on a local
  storage of a node the guest has left are not found;
- `backupJob`: `false` when Proxmox lists the guest among those no backup job
  covers, `true` when it does not, and left out when Proxmox could not be
  asked;
- `warnings`: the parts that could not be read (`snapshots`, `backups`,
  `backup-job`) with the reason. The rest of the response is still there, so a
  storage that is offline does not hide the snapshots.

**Proxmox privileges.** Snapshots need `VM.Audit` on the guest, the archives
`Datastore.Audit` on the backup storages (or `VM.Backup` on the guest), and
the backup job coverage `Sys.Audit` on `/`.

The inventory carries the same `backupJob` for every guest that is not a
template, at the cost of one more request per instance.

The result of a single backup run is not part of this: a job that backs up
several guests is one Proxmox task.

## Health API

The health of an instance: quorum and nodes, high availability, Ceph and
pending updates.

```
GET /api/proxmox/entities/:kind/:namespace/:name/health
GET /api/proxmox/inventory/instances/:instance/health
```

Each route has the access rules of the details route next to it and needs
`proxmox.health.read` on top; both only read. The first one answers for an
entity that refers to an instance as a
whole, and with an input error for a guest, a group or a node.

- `level`: `critical` when the cluster is not quorate, Ceph reports
  `HEALTH_ERR` or an HA service is in the state `error` or `fence`; `warning`
  when a node is not online, Ceph reports a warning or an HA service is in
  `recovery`; `ok` otherwise. Pending updates do not count.
- `cluster`: the name and whether it is `quorate`; left out for a standalone
  node.
- `nodes`: each with its `status` (`online`, `offline` or `unknown`) and, when
  known, `pendingUpdates`: the number
  of packages Proxmox lists as upgradable from the node's package cache. The
  backend does not make a node refresh its package lists.
- `ha`: the node that manages the services and the `services` with their
  state; an empty list when high availability is not used.
- `ceph`: the `status` and health `checks` Ceph reports; left out when the
  instance does not run Ceph.
- `warnings`: the parts that could not be read (`quorum`, `ha`, `ceph`,
  `updates`) with the reason. The rest of the response is still there. When
  the cluster status cannot be read, the quorum is taken from the HA status.
- One read costs four requests to Proxmox plus one per node that is not
  offline, at most
  eight at a time. Nothing is cached.

**Proxmox privileges.** Quorum, high availability and Ceph need `Sys.Audit`
on `/`. Proxmox lists pending updates only to a connection with `Sys.Modify`
on the node, a privilege that also allows changing the node's settings.
Whether a count of updates is worth that is your call: without it the
response says that the updates are not known, and everything else works.

## Tasks API

The most recent Proxmox tasks of a guest or node: what was done, by whom,
when, and how it ended.

```
GET /api/proxmox/entities/:kind/:namespace/:name/tasks
GET /api/proxmox/entities/:kind/:namespace/:name/guests/:vmid/tasks
GET /api/proxmox/inventory/instances/:instance/guests/:vmid/tasks
GET /api/proxmox/inventory/instances/:instance/nodes/:node/tasks
```

Each route has the access rules of the details route next to it and needs
`proxmox.task.read` on top; all of them only read. The first one answers
for an entity that refers to a single
guest or to a node, and with an input error for an instance or a group.

- The response lists up to 25 `tasks`, newest first: for a guest those about
  it on the node it is on, for a node all of its tasks, finished and running.
- Every task has its Proxmox `id` (UPID), `type` (`qmstart`, `vzdump`, …),
  `subject` (usually a guest id), `user`, `node`, `startTime`, `endTime` once
  it has ended, and an `outcome`: `running`, `ok`, `warning` or `failed`.
  For warnings and failures `message` is what Proxmox says about it.
- `?errors=true` returns the most recent tasks that did not succeed instead.
  Proxmox does the filtering, so a failure is found behind any number of
  successful tasks.
- One read is two requests to Proxmox.

**Proxmox privileges.** A connection sees the tasks of a guest with `VM.Audit`
on it and all tasks of a node with `Sys.Audit` on the node. Without them
Proxmox lists only the tasks the connection started itself, and does not say
that it left something out.

## Power API

The power menu of the frontend plugin starts, shuts down, reboots and stops
virtual machines and containers through these routes — the only ones of the
HTTP API that change anything in Proxmox:

```
POST /api/proxmox/entities/:kind/:namespace/:name/power
POST /api/proxmox/entities/:kind/:namespace/:name/guests/:vmid/power
POST /api/proxmox/instances/:instance/guests/:vmid/power
```

with the body `{ "action": "start" | "shutdown" | "reboot" | "stop" }`. The
first is for an entity that refers to one guest, the second for a guest of an
entity that refers to several, the third for any guest of an instance.

- **Who may call them.** A signed-in user with the permission
  `proxmox.guest.power`, who can also see the guest: they have
  `proxmox.entity.read` and the catalog returns the entity to them (and
  the guest belongs to its group), or they have `proxmox.inventory.read`
  for the third route. All of these permissions may be limited to some
  guests. The permission alone opens
  nothing, and seeing a guest alone does not allow to stop it.
- **What comes back.** The guest, the action, the Proxmox task id and
  `finished`. The backend waits up to ten seconds for the task: a task that
  fails in that time fails the request with Proxmox's exit status; one that
  is still running is reported with `finished: false` and left to Proxmox.
- **Every attempt is audited** as the [audit event](#audit-events)
  `guest-power` with the user, the action, the entity or
  instance and the guest id, and whether it succeeded — including attempts
  that were denied.
- **Proxmox privileges.** The connection needs `VM.PowerMgmt` on the guests.
  Without it Proxmox rejects the request and the caller is told so.
- Templates are refused. Suspend, resume and reset are only available as
  [actions](#actions).

Without a permission policy every signed-in user has the permission. To keep
the views read-only, or to open the menu to some users only (for some guests
only, see [Permissions for some resources only](#permissions-for-some-resources-only)):

```ts
import { proxmoxGuestPowerPermission } from '@backstage-community/plugin-proxmox-common';

// inside PermissionPolicy.handle(request, user)
if (isPermission(request.permission, proxmoxGuestPowerPermission)) {
  return {
    result: user?.info.ownershipEntityRefs.includes('group:default/infra')
      ? AuthorizeResult.ALLOW
      : AuthorizeResult.DENY,
  };
}
```

## Notifications to owners

The backend can tell the owners of guests about their guests, through
[Backstage notifications](https://backstage.io/docs/notifications/). Who
owns a guest is what the [inventory](#inventory-api) says: the owners of the
catalog entities that refer to it. Nothing is sent unless the configuration
asks for it:

```yaml
proxmox:
  notifications:
    # Which guests have no recent backup, as often as the schedule says.
    staleBackups:
      schedule:
        frequency: { hours: 24 }
        timeout: { minutes: 10 }
    # When `proxmox:drain-node` is about to move guests to another node.
    drains: true
    # Who hears about guests that nobody owns. Left out, nobody does.
    fallbackOwner: group:default/platform
```

| Setting                 | What is sent                                                                                                                                                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `staleBackups.schedule` | On that schedule, one notification per owner that names their guests with a "no recent backup" finding of the [report](#reports-api). Every run renews the notification of an owner instead of adding one                  |
| `drains`                | Before [`proxmox:drain-node`](#emptying-a-node) moves the first guest, one notification per owner that names the node and their guests that move. A notification that cannot be sent is logged and does not stop the drain |
| `fallbackOwner`         | The entity that receives both kinds for guests without an owner; a group or a user                                                                                                                                         |

- The [notifications backend](https://backstage.io/docs/notifications/)
  has to be installed. Without it every notification fails with a warning
  in the log, and nothing else is affected.
- A notification to a group reaches its members, as the notifications
  backend resolves them. A guest with several owners is named to each.
- The guests are read with the backend's own credentials, not those of a
  user: a scheduled run has none, and whoever drains a node need not be
  allowed to see who owns its guests.
- The notifications link to the Proxmox page under `/proxmox`: for an owner
  to the guests filtered to their own, for the fallback owner to the
  reports or the node.
- A guest that is not in the catalog has no owner.
  [Ingesting guests](../catalog-backend-module-proxmox/README.md) with an
  owner from a tag, the pool or the description gives them one.

## Behaviour worth knowing

`get-vm` reports `name` where `get-container` reports `hostname`.

`set-container-power-state` offers only `start`, `stop`, `shutdown` and
`reboot`. Proxmox does not support suspending or resuming a container, so those
requests are rejected as invalid input before any request is made.

`proxmox:delete-pool` removes a pool only. Its member VMs, containers and
storages are never deleted; `removeMembers` detaches them from the pool so the
pool itself can be removed.

## Trying it out

Start the demo instances in `pve8/` and `pve9/`, or one of them (see their
READMEs), and run the templates from the scaffolder of the dev app: `yarn
start` in the workspace root. Its `app-config.yaml` has both instances as
connections, at `https://localhost:8008` and `https://localhost:8009`, with
their seeded tokens.

```bash
(cd pve8 && podman compose up -d --build)
(cd pve9 && podman compose up -d --build)
```

The seeded fixtures the templates default to: node `pve`, storages `local` and
`backup`, pools `pool-dev` and `pool-prod`, VMs 101 (`web-01`) and 102
(`db-01`), containers 201 (`cache-01`) and 202 (`proxy-01`). VM 101 is running
and can be stopped and started with `proxmox:set-vm-power-state`. The other
guests are config-only and cannot be started inside the container, so the
action reports the Proxmox task failure for them.

## Verification status

Every template below was executed through the real Backstage scaffolder — the
real actions-registry bridge, connection resolution, token authentication and
UPID polling — against a **scripted Proxmox stand-in** that serves the same
fixtures the `pve8`/`pve9` seed script creates. What is _not_ covered is the
real Proxmox API's exact responses; running the templates against a live
instance is still worth doing before trusting this against production
hardware.

| Template                                 | Action                                                                                                                             | Result against the stand-in                                                                                                        |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Proxmox — List Nodes                     | `proxmox:list-nodes`                                                                                                               | Returned the node with status and usage                                                                                            |
| Proxmox — Get VM                         | `proxmox:get-vm`                                                                                                                   | Read VM 101, config and status                                                                                                     |
| Proxmox — Get Container                  | `proxmox:get-container`                                                                                                            | Read container 201, reporting its hostname                                                                                         |
| Proxmox — Create VM                      | `proxmox:create-vm`                                                                                                                | Allocated a VMID, created the VM, awaited the task                                                                                 |
| Proxmox — Clone VM                       | `proxmox:clone-vm`                                                                                                                 | Cloned VM 101 to an allocated VMID                                                                                                 |
| Proxmox — Create Container               | `proxmox:create-container`                                                                                                         | Created the container from an OS template                                                                                          |
| Proxmox — Update VM Configuration        | `proxmox:update-vm-config`                                                                                                         | Applied only the given field; others untouched                                                                                     |
| Proxmox — Set VM Power State             | `proxmox:set-vm-power-state`                                                                                                       | Started a stopped VM, reported it running                                                                                          |
| Proxmox — Set Container Power State      | `proxmox:set-container-power-state`                                                                                                | Started a stopped container                                                                                                        |
| Proxmox — Delete VM                      | `proxmox:delete-vm`                                                                                                                | Stopped and removed a running VM                                                                                                   |
| Proxmox — Delete Container               | `proxmox:delete-container`                                                                                                         | Removed a stopped container                                                                                                        |
| Proxmox — Create Resource Pool           | `proxmox:create-pool`                                                                                                              | Created the pool                                                                                                                   |
| Proxmox — Update Resource Pool           | `proxmox:update-pool`                                                                                                              | Updated the comment and added a member                                                                                             |
| Proxmox — Delete Resource Pool           | `proxmox:delete-pool`                                                                                                              | Detached the member, then removed the pool                                                                                         |
| Proxmox — Wait for Tasks                 | `proxmox:wait-for-tasks`                                                                                                           | Succeeded on an empty list without polling                                                                                         |
| Create Two VMs and Wait (showcase)       | `proxmox:create-vm` ×2, `proxmox:wait-for-tasks`                                                                                   | Both VMs created and both tasks awaited                                                                                            |
| Request a virtual machine (self-service) | `proxmox:clone-vm`, `proxmox:update-vm-config`, `proxmox:set-vm-power-state`, `proxmox:wait-for-guest-addresses`, `fetch:template` | Cloned, sized to the chosen size, user and keys set, started when asked, address reported, component rendered with its annotations |
| Request a container (self-service)       | `proxmox:create-container`, `fetch:template`                                                                                       | Created in the chosen size, component rendered with its annotations                                                                |

Also confirmed end to end:

- **Concurrency.** In the showcase run, both `create-vm` requests were issued
  before the first task poll — the creates do not serialise.
- **Blank optional parameters.** Running the create-VM template with only node
  and name posts exactly `vmid` and `name` to Proxmox, nothing empty.
- **Dry runs.** The read-only templates (`list-nodes`, `get-vm`,
  `get-container`, `wait-for-tasks`) execute; every destructive one logs
  `Skipping because … does not support dry-run` and makes no Proxmox call. The
  showcase dry-runs cleanly: its two create steps are skipped and the awaiting
  step ignores the placeholder values the dry run substitutes for their
  outputs, making no Proxmox call.
- **Reports.** `GET /reports` against the dev instance (read requests
  only): its two stopped containers are reported as holding disk (its
  virtual machines have none), all six guests as without a backup job, and
  the three entities of the dev catalog that name a guest or tag that does
  not exist as missing in Proxmox; no guest is without an entity, as the
  catalog module ingests them all. Oversized guests are covered by unit
  tests only, as the dev instance cannot run a guest for a week.
  All six guests are also reported as never backed up, which is true: the
  backup storage of the dev instance is empty. Old backups, failed
  verifications and shared storages are covered by unit tests only.
- **Capacity.** `GET /capacity` against the dev instance (read requests
  only) lists its node with six guests, none running, 10 CPUs and 8.5 GiB
  configured, and its two storages without a forecast, as the instance has
  not recorded a month. Its token sees neither the CPUs nor the memory of
  the node, so the ratios show as "—" there. Commitment figures, trends and
  the day a storage is full are covered by unit tests.
- **Maintenance.** `GET /maintenance` against the dev instance (read
  requests only) lists its node with version 8.4.21, its kernel, uptime, no
  pending updates and six guests, none running. With the read-only token of
  the dev instance Proxmox refuses the pending updates (`Sys.Modify`); the
  dev backend uses the administrator token. The dev node is containerised
  and lists no kernel packages, so a pending reboot is covered by unit
  tests only.
- **Draining.** Run against the scripted stand-in with three nodes: the two
  running virtual machines were migrated online and the running container
  by restart, one after the other and each awaited, to the nodes with the
  most free memory; a second run found nothing to move. Not verified
  against a real cluster.
- **Reading actions.** The example templates of `proxmox:list-guests`,
  `proxmox:get-report`, `proxmox:get-health`, `proxmox:get-capacity` and
  `proxmox:get-maintenance` ran through the scaffolder
  against the dev instance (read requests only): the two stopped containers
  with their pools and catalog entities, the six guests without a backup
  with the counts of every kind, and the health of the instance. An unknown
  connection fails the task. Permissions that are denied or conditional are
  covered by unit tests only; the dev backend allows everything.
- **Self-service.** A request with only the required values sends no empty
  pool, tags or description; the sizes arrive as numbers; the start step is
  skipped unless asked for; a component name that is no valid entity name is
  refused before anything is created.
- **Cloud-init and the address.** Run against a scripted stand-in for
  Proxmox, as the guests of the dev instance cannot be started: a request
  with a user and two keys posts `ciuser` and the encoded `sshkeys` with
  cores and memory in one change; with "start" and "wait" the run asks the
  guest agent until it answers and reports its IPv4 address; without
  "start" the waiting step is skipped and the result says so; a request
  without user and keys sends no cloud-init setting. Not verified against a
  real cloud-init image.
- **Resizing and retiring.** Covered by unit tests against a scripted
  stand-in for Proxmox and by the checks of the templates only: the guests
  of the dev instance are not changed or deleted.
- **Notifications.** With the notifications backend in the dev backend and
  a schedule configured, the task registered and its run reported four
  owners told and none failed. The owners of the dev guests are groups
  without members, so no notification was seen in an inbox; what is sent,
  to whom, is covered by unit tests, and so is the announcement of a drain,
  which is not run against the dev instance.
- **Permissions.** Covered by unit tests: every route and every action is
  refused without each of its permissions before Proxmox is asked
  anything, and conditional decisions are matched against the guest, node
  or instance. The dev backend allows every permission, so there the
  read-only templates ran as before and nothing was denied.
- **Form fields and their lists.** `GET /inventory/pools` and
  `GET /inventory/os-templates` were read from the dev instance (two pools;
  no container template is downloaded there, so that list was empty, without
  an error). The forms of the request, resize and retire templates were
  opened in the dev app and filled in up to the review page: the node
  followed the connection, the storage picker offered `local` and not the
  backup-only storage, the pools came from the new route, and retiring
  showed connection, node, VMID and name of the picked machine. Nothing was
  created or deleted. Narrowing by tag, by pool and by a second connection,
  the text fallback and conditional decisions are covered by unit tests
  only.
- **Catalog.** All 32 templates register — 25 `proxmox-action`, one
  `proxmox-showcase`, six `proxmox-self-service` — and all 25 actions appear
  in the scaffolder.

## Development

```bash
yarn workspace @internal/plugin-proxmox-backend test
```

Unit tests run against a fake Proxmox instance (from
`@backstage-community/plugin-proxmox-node/testUtils`), so they
need no Proxmox and no network. They cover connection resolution and lookup,
both auth methods, TLS options, error mapping, secret redaction, UPID polling
(success, failure, timeout, no-wait), each action, and the templates' agreement
with the action schemas.
