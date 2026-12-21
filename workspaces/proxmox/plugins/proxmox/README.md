# @backstage-community/plugin-proxmox

## [Proxmox Virtual Environment](https://www.proxmox.com/en/products/proxmox-virtual-environment/overview) (Proxmox VE)

Shows what a catalog entity is in Proxmox VE:
the live status, resource usage and configuration of the instance, node,
virtual machine or container it refers to.

It adds two things to the entity page of every entity with a `proxmox.com/`
annotation:

- a **card** on the Overview with the status and the key facts;
- a **"Proxmox" tab** with everything Proxmox reports.

And it adds a **"Proxmox" page** to the main navigation with the inventory of
all connected Proxmox instances: every node, virtual machine and container,
whether the catalog knows it or not. See [The Proxmox page](#the-proxmox-page).

The plugin is built for the
[new frontend system](https://backstage.io/docs/frontend-system/) and with
[Backstage UI](https://ui.backstage.io). It does not provide components for
the legacy frontend system.

## Installation

1. Install and configure
   [`@backstage-community/plugin-proxmox-backend`](../proxmox-backend), which
   reads the details from Proxmox.

2. Add the frontend plugin to your app:

   ```bash
   yarn --cwd packages/app add @backstage-community/plugin-proxmox
   ```

That is all in an app with
[feature discovery](https://backstage.io/docs/frontend-system/architecture/app/#feature-discovery).
Without it, add the plugin to the `features` of `createApp`:

```ts
import proxmoxPlugin from '@backstage-community/plugin-proxmox';

const app = createApp({ features: [proxmoxPlugin] });
```

## Configuration

The extensions can be switched off or adjusted in the `app-config.yaml`:

```yaml
app:
  extensions:
    # Remove the card from the Overview
    - entity-card:proxmox/details: false
    # Remove the Proxmox page and its navigation item
    - page:proxmox: false
    # Or move and rename the page
    - page:proxmox:
        config:
          path: /infrastructure/proxmox
          title: Virtualization
    # Move the tab to another group, or rename it
    - entity-content:proxmox/details:
        config:
          group: documentation
          title: Virtual machine
```

| Extension                        | What it is                               |
| -------------------------------- | ---------------------------------------- |
| `entity-card:proxmox/details`    | The card on the Overview                 |
| `entity-content:proxmox/details` | The "Proxmox" tab, at the path `proxmox` |
| `page:proxmox`                   | The "Proxmox" page, at `/proxmox`        |
| `api:proxmox`                    | The client of the backend plugin         |

## Catalog integration

![The Proxmox card on the entity page of a virtual machine](../../docs/screenshots/catalog-entity-vm-overview.png)

![The card of an entity whose virtual machine does not exist](../../docs/screenshots/catalog-entity-missing-guest.png)

### Which entities get the views

Every entity that carries at least one of these annotations, whatever its kind:

| Annotation             | Value                                                                           |
| ---------------------- | ------------------------------------------------------------------------------- |
| `proxmox.com/vmid`     | Numeric id of a virtual machine or container, or several separated by commas    |
| `proxmox.com/tag`      | A Proxmox tag, or several separated by commas: every guest that has one of them |
| `proxmox.com/pool`     | Name of a resource pool: every guest in it                                      |
| `proxmox.com/node`     | Name of a node                                                                  |
| `proxmox.com/instance` | Host and port of the Proxmox connection, or its title from the app-config       |

What is shown follows from the annotations: with a `vmid` the virtual machine
or container with that id, or the group of guests when there are several ids;
otherwise with a `tag` or `pool` the group of guests they select; otherwise
with a `node` that node; otherwise the instance.

The entities ingested by
[`@backstage-community/plugin-catalog-backend-module-proxmox`](../catalog-backend-module-proxmox)
already have them. To show the virtual machine a service runs on, annotate the
service yourself:

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: shop
  annotations:
    proxmox.com/vmid: '101'
    # Only needed when more than one Proxmox connection is configured:
    proxmox.com/instance: pve.example.com:8006
spec:
  type: service
  owner: team-a
  lifecycle: production
```

A `vmid` is enough: the plugin finds out whether it is a virtual machine or a
container and which node it runs on right now, so the views keep working after
a migration.

![The Proxmox card on a component that is annotated with the id of a virtual machine](../../docs/screenshots/catalog-entity-component-overview.png)

![The "Proxmox" tab of that component](../../docs/screenshots/catalog-entity-component-proxmox-tab.png)

### Several guests on one entity

A service rarely runs on one machine. Name all of them, or let Proxmox say
which ones belong together:

```yaml
metadata:
  annotations:
    # Either the ids ...
    proxmox.com/vmid: '101, 102, 201'
    # ... or everything tagged "shop" (or with one of several tags: 'shop, db'),
    proxmox.com/tag: shop
    # and/or everything in a resource pool. With both, a guest has to match both.
    proxmox.com/pool: pool-prod
```

- The card and the tab then show the group: how many guests there are and how
  many are running, and CPU, memory and disk over all of them. The tab adds
  graphs for the group and a table of the guests; a row opens that guest with
  everything the tab shows for a single guest, and a link leads back. The
  address says which guest is open (`?vmid=102`), so it can be shared.
- Tags and pools are looked up on every read: a guest that gets the tag shows
  up, one that loses it is gone. Tags are compared without regard to case,
  pool names exactly. Templates are not selected; an id list takes whatever
  it names.
- Ids win over selectors, so `vmid` next to `tag` means just those ids. Ids
  that do not exist are pointed out; a selector that matches nothing is
  explained, not an error.
- A group lives on one instance, the one `proxmox.com/instance` names.
- The graphs of a group come from the usage Proxmox recorded and advance once
  a minute; the bars and the table follow every 5 seconds.
- **Whoever may read the entity sees its guests**, as with a single id. A tag
  or pool selector covers whatever matches it in Proxmox, now and later, so
  consider who may edit both the entity and the tags.
- The connection's token decides what can be selected at all: guests it may
  not audit are not in the group.

## The Proxmox page

The page at `/proxmox` looks into all configured Proxmox instances at once.

### Overview

`/proxmox/overview`, where the page opens, answers "is everything up, and how
full are we?":

- **Summary cards** count the nodes that are online, the running virtual
  machines and containers (without templates) and the instances that could be
  read, and add up the CPU and memory in use on the nodes and the space used
  on the storages. Each card leads to the list behind it.
- **Needs attention** counts the findings of the reports, the nodes that wait
  for a reboot or have updates pending, and the storages that are 90 % full
  or will be within 30 days, each with a link to its tab.
- **Node cards** show the status, the CPU, memory and root filesystem usage,
  the uptime and how many guests run. Nodes that are not online come first.
- **Instance cards** say how each cluster is doing, as the
  [Health card](#health-of-an-instance) of the instance does.
- **Top consumers** names the five running guests that use the most CPU and
  the five that use the most memory, ranked by cores and bytes in use and not
  by percentage.
- **Owned by my teams** counts the guests you or your groups own and opens
  the list of them. It is left out when you own none.

Things to know:

- A figure that nothing reports says "unavailable" and is not shown as zero.
- The storage total adds up what Proxmox reports per storage, so two storages
  that are directories on one disk count that disk twice.
- "Needs attention" and the instance cards are read when the overview is
  opened and on refresh, not every 30 seconds. Each part is read on its own:
  one that cannot be read says so.
- With a permission that does not cover an instance as a whole, its card says
  that the health could not be read.

![The overview of the Proxmox page](../../docs/screenshots/proxmox-page-overview.png)

### Reports

`/proxmox/reports` says where Proxmox and the catalog have drifted apart, and
which guests hold resources they do not use:

- guests that no catalog entity refers to;
- entities whose annotations name a guest, node or instance that does not
  exist;
- stopped guests that still have disk space allocated;
- guests that ran all week on less than 10 % of their CPUs or 30 % of their
  memory;
- guests without a backup job;
- guests whose last good backup is more than eight days old, or that were
  never backed up.

Every row links to the guest or the entity. The report is made when the tab
is opened and on request, and covers what your permissions cover.

![The reports of the Proxmox page](../../docs/screenshots/proxmox-page-reports.png)

### Capacity

`/proxmox/capacity` answers "is there room?" before the next request is
granted:

- **Per node**, and per instance with several nodes: the CPUs assigned to
  running guests as a ratio of the CPUs there are (`1.5 : 1`), the memory
  assigned to them as a share of the memory there is, the memory that is
  still free to assign, and what both would be if every stopped guest ran
  too. Memory above 100 % is marked "overcommitted".
- **Per storage**: how much it grew per day over the last month and when it
  is full at that rate, soonest first. A storage that is full within 30 days
  is marked.

The figures are read when the tab is opened and on request.

![The capacity view of the Proxmox page](../../docs/screenshots/proxmox-page-capacity.png)

### Maintenance

`/proxmox/maintenance` lists every node with its Proxmox VE version, the
kernel it runs, its pending package updates, its uptime and how many guests
run on it. A node that has a newer kernel installed than it runs says "reboot
pending" and names that kernel; those nodes come first.

To empty a node before a reboot, run the `proxmox:drain-node` action of the
backend plugin.

![The maintenance view of the Proxmox page](../../docs/screenshots/proxmox-page-maintenance.png)

### Lists

Four lists, each with an address of its own:

| List                            | Address              |
| ------------------------------- | -------------------- |
| Virtual machines and containers | `/proxmox/guests`    |
| Nodes                           | `/proxmox/nodes`     |
| Storages                        | `/proxmox/storages`  |
| Instances                       | `/proxmox/instances` |

The lists can be sorted and are shown in pages of 20 rows. They show the
usage of every guest, node and instance as bars, and for instances the
storage of all nodes together. An instance that cannot be read is named with
the reason, and the other instances are shown all the same.

![The list of virtual machines and containers](../../docs/screenshots/proxmox-page-guests.png)

![The list of nodes](../../docs/screenshots/proxmox-page-nodes.png)

![The list of instances](../../docs/screenshots/proxmox-page-instances.png)

### Storages

The storages list shows every storage with its type, what it holds, its
status, its nodes and how full it is; sort by "Usage" to see which one runs
full. A shared storage, which every node reports, is one row. Storages the
Proxmox connection may not audit (`Datastore.Audit`) are not reported by
Proxmox and therefore missing.

![The list of storages](../../docs/screenshots/proxmox-page-storages.png)

### Filters

A filter bar narrows a list by instance, node, type, status and tags, and a
text search by name or id. Different filters narrow the list, several values
of one filter widen it. Nodes are filtered by instance and status, storages
by instance, node and status.

The filters are part of the address, so a filtered list can be bookmarked and
shared: `/proxmox/guests?status=stopped&tag=prod`.

### Owner filter

Guests can also be filtered by owner: the owners of the catalog entities that
refer to a guest. "My teams and me" selects what you or one of your groups
own, so `/proxmox/guests?owner=mine` is "my team's machines" for whoever
opens it.

A guest without a catalog entity has no owner;
[ingesting guests](../catalog-backend-module-proxmox/README.md) gives them
one. The filter is a view, not a restriction: what somebody may see is
decided by the `proxmox.inventory.read` permission.

### Detail pages

Every row opens a page of its own with the same details as the entity tab,
also for resources without a catalog entity. Resources with catalog entities
link to them; the others are marked "Not in catalog".

![The page of a virtual machine](../../docs/screenshots/proxmox-page-guest-details.png)

![The page of an instance](../../docs/screenshots/proxmox-page-instance-details.png)

### Refresh

The lists are read when the page is opened, on "refresh", and every
30 seconds while the page is visible; a detail page every 5 seconds. The
backend shares what it read from Proxmox between everybody for a few seconds,
so a list can be that much behind; "refresh" asks for what Proxmox says now.

### Permission

The page shows everything the connection of the backend plugin can see, so it
is guarded by the permission `proxmox.inventory.read`. Users without it see
a note instead of the inventory, and the backend rejects their requests. See
the [backend README](../proxmox-backend/README.md#permission) for a policy
example; without a permission policy every signed-in user may see the page.

A policy can also limit the permission to some resources: an instance, a
resource pool, a tag. The lists then show those resources and say that only a
part of the inventory is listed, and the page of anything else says that the
user is not allowed to view it. See
[Permissions for some resources only](../proxmox-backend/README.md#permissions-for-some-resources-only).

The entity card and tab do **not** need this permission. They need
`proxmox.entity.read`, on top of read access to the entity in the catalog.

What a view shows next to the details has permissions of its own: the usage
history, what a guest reports about itself, its snapshots and backups, the
tasks, the health of an instance, and the reports, capacity and maintenance
of the Proxmox page. The plugin asks the backend once per page what the user
may do, and leaves out what would be refused instead of asking for it:

- a card or a tab that needs a permission the user lacks is not shown;
- the graphs show the live readings alone, without a timeframe to choose,
  when the history may not be read;
- a view that cannot show anything says which permission is missing.

A permission that a policy allows for some resources only is tried, and a
refusal of the backend is shown in place of the data. All permissions are
listed in the
[backend README](../proxmox-backend/README.md#all-permission-keys).

The navigation item is shown to everyone, since the navigation cannot be
decided per user by a plugin. To hide the page from all users, disable it as
shown under [Configuration](#configuration).

## What is shown

|                               | Card                                                                                    | "Proxmox" tab                                                                                                                                |
| ----------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Virtual machine and container | Status, id, node, connection, CPU, memory, swap, disk, uptime, tags                     | The same plus network and disk I/O, HA state and lock; general settings; disks or mount points; network devices; **every configuration key** |
| Several guests                | Connection, number of guests and of running ones, CPU, memory and disk over all of them | The same plus usage graphs of the group and a table of the guests with status, node, usage and tags; each guest opens in the tab             |
| Node                          | Status, connection, CPU, memory, root filesystem, swap, load, uptime, number of guests  | Versions, CPU model, CPU, memory, root filesystem, swap, load, uptime; a table of its virtual machines and containers                        |
| Instance                      | Connection, version, cluster, number of nodes and of guests                             | The same plus a table of the nodes with status and usage                                                                                     |

Both views link to the object in the Proxmox web interface. For a running
virtual machine or container they also offer **Open console**, and for a node
**Open shell**: the link opens the noVNC console, the container terminal or
the node shell of Proxmox in a new browser tab. The console is Proxmox's own
page, so it asks for a Proxmox sign-in and needs the privileges for the
console there (`VM.Console`, or `Sys.Console` for a node); Backstage neither
proxies it nor decides who may use it. Stopped guests and templates have no
console link.

Things to know:

- The details are read when a view is shown, when you press the refresh
  button, and again while the page is visible: every 5 seconds on the tab,
  every 30 seconds on the card. Nothing is cached.
- A running guest shows its current usage; a stopped one shows what is
  configured. Figures Proxmox does not report, such as those of an offline
  node, are shown as "unavailable", never as zero.
- When the details cannot be read, the view says why: the guest no longer
  exists, the entity has to name an instance, Proxmox rejected the
  credentials, or the backend plugin is not installed.
- **The complete guest configuration is visible to everyone who may read the
  entity.** It can contain things like the description, MAC addresses and
  cloud-init settings. Access is decided by the catalog alone; see the
  [backend README](../proxmox-backend/README.md#entity-details-api).
- The views read, with one exception: the [power menu](#power-menu). To
  create or change guests, use the actions of the backend plugin.

![The "Proxmox" tab of a virtual machine](../../docs/screenshots/catalog-entity-vm-proxmox-tab.png)

![The "Proxmox" tab of a container](../../docs/screenshots/catalog-entity-container-proxmox-tab.png)

## Usage graphs and bars

The tab and the detail pages of the Proxmox page show the usage as graphs
that move:

| Object                        | Graphs                                                                   |
| ----------------------------- | ------------------------------------------------------------------------ |
| Virtual machine and container | CPU, memory, network, disk I/O, disk usage                               |
| Node                          | CPU with I/O wait, load, memory with swap, network, root filesystem      |
| Instance                      | CPU, memory, network and root filesystem of all its nodes taken together |

- A graph opens with **the last hour as Proxmox recorded it** (one point a
  minute) and then gets a new point with every reading, every 5 seconds.
  Points older than an hour drop out.
- What a reading contains moves live: CPU, memory, swap, disk usage and load,
  and the network and disk I/O rates of a guest, which are worked out from
  its traffic counters. The network graph of a node and all graphs of an
  instance advance **once a minute**, when the recorded history is read
  again.
- The **timeframe** can be changed to the last day, week, month or year.
  Proxmox keeps about 70 points for each: one every 30 minutes for the day,
  every 3 hours for the week, every 12 hours for the month and every week for
  the year. These are averages, so a short peak does not show in a long
  timeframe. Longer timeframes show what Proxmox recorded, without the live
  points; the choice is not remembered when the page is left.
- A graph without data says why: the guest is stopped, the node is offline,
  or Proxmox does not report the value, as it is for the disk usage of a
  virtual machine. If the history cannot be read, the usage section says so
  and offers a retry; the rest of the page is not affected.
- Nothing is read while the page is hidden.

Wherever a usage has a total (CPU, memory, swap, disk, root filesystem,
storage) it is shown as a **bar** next to the figure: in the lists of the
Proxmox page, in the tables of the detail views and on the card. A bar
changes its colour from 75 % and again from 90 %; the figure is always there
as text, and a stopped guest shows what it may use instead of an empty bar.
On the card, CPU and memory of a guest or node also get a small graph of the
last hour.

![The usage graphs on the page of a node](../../docs/screenshots/proxmox-page-node-details.png)

## IP addresses and guest system

For a running virtual machine or container, the overview card lists its
**IP addresses** (without link-local ones), and the tab and the guest page show
a **Guest system** card: hostname, operating system and kernel, and the network
interfaces with their IP and MAC addresses.

- A **container** reports its interfaces through Proxmox; nothing has to be
  installed.
- A **virtual machine** is asked through the
  [QEMU guest agent](https://pve.proxmox.com/wiki/Qemu-guest-agent), which has
  to be installed in the guest and enabled in the options of the virtual
  machine. Without it the card says so; Proxmox has no other way to learn the
  addresses.

The card explains itself when there is nothing to show: the guest is not
running, the agent is not enabled or does not answer, or the Proxmox connection
is not allowed to ask (see the
[backend plugin](../proxmox-backend/README.md#guest-information-api)). The guest
is asked once a minute, apart from the status and the graphs, so that a guest
that is slow to answer holds nothing else up.

## Snapshots and backups

For every virtual machine and container, running or not, the tab and the guest
page show two cards:

- **Snapshots** lists the snapshots of the guest, newest first, with their
  description, the snapshot they are based on and whether they include the
  memory of the running guest.
- **Backups** lists the newest backup archives of the guest in the backup
  storages of the node it is on, with storage, format, size, notes, the
  protection flag and, on storages that verify, the verification state. It
  also says whether a **backup job** covers the guest, and warns when none
  does.

The overview card shows the **last backup** and the same warning, and the
guests list of the Proxmox page has a sortable **Backup job** column: sort by
it to see the guests no job covers. Templates are never flagged.

The views only read; snapshots are taken and backups restored in Proxmox. What
the Proxmox connection is not allowed to read is named in the card instead of
shown as empty; see the
[backend plugin](../proxmox-backend/README.md#protection-api) for the
privileges.

## Health of an instance

The "Proxmox" tab of an entity that refers to an instance, and the instance
page of the Proxmox page, have a **Health** card:

- **Overall**: "healthy", "needs attention" (a node is not online, Ceph reports
  a warning, an HA service is being recovered) or "critical" (the cluster has
  no quorum, Ceph reports an error, an HA service is in the state `error` or
  `fence`).
- **Quorum**, and for a standalone node that none is needed.
- **Nodes**: how many are online, and which are offline or in a state
  Proxmox does not know.
- **High availability**: how many services Proxmox manages and which of them
  are in trouble; "not used" when none is defined.
- **Ceph**, only when the instance runs it: the status and the health checks
  Ceph reports.
- **Updates**: the pending package updates per node, as of the last time the
  node refreshed its package lists (Proxmox does that daily). They do not
  change the overall level.

A part that cannot be read is named below the list with the reason, and the
other parts are shown all the same. The card reads once a minute. What the
connection needs to see each part is described in the
[backend README](../proxmox-backend/README.md#health-api).

![The "Proxmox" tab of an instance with its health card](../../docs/screenshots/catalog-entity-instance-proxmox-tab.png)

## Tasks

The "Proxmox" tab of a virtual machine, container or node, the view of an
opened guest of a group, and the guest and node pages of the Proxmox page
have a **Tasks** card: the last 25 things Proxmox did to the guest or on the
node, newest first.

- Each task is listed with what it was ("Start", "Backup", "Migrate"; a task
  the plugin has no name for keeps the one Proxmox gives it), what it was
  about, when it started, how long it took and who started it.
- The **result** is "OK", "running", "warnings" or "failed". A failed task
  shows the reason Proxmox gives, for example "start failed: QEMU exited with
  code 1".
- **Failed only** asks Proxmox for the last failures, so they are found even
  when many successful tasks, or console sessions on a node, came after them.
- The tasks of a guest are those on the node it is on now.
- The card reads on its own every 30 seconds; when it fails, the rest of the
  view is not affected.

The log of a task, and stopping one, stay in Proxmox. What the connection may
see is described in the
[backend README](../proxmox-backend/README.md#tasks-api).

![The "Proxmox" tab of a node with its tasks card](../../docs/screenshots/catalog-entity-node-proxmox-tab.png)

## Power menu

Wherever a single virtual machine or container is shown — the card, the tab
(also for a guest opened from a group) and the guest's page on the Proxmox
page — a **Power** menu offers:

| Entry     | What Proxmox does                                 | Available while |
| --------- | ------------------------------------------------- | --------------- |
| Start     | Starts the guest                                  | stopped         |
| Shut down | Asks the guest's operating system to shut down    | not stopped     |
| Reboot    | Shuts the guest down and starts it again          | not stopped     |
| Stop      | Ends the guest immediately, like pulling the plug | not stopped     |

- Shut down, Reboot and Stop ask for confirmation first; Start does not.
- Afterwards the view says what happened: the action finished, it was
  requested and Proxmox is still working on it (a shutdown easily takes
  longer than the ten seconds the backend waits), or it failed and why. The
  status in the view follows on its own.
- The menu needs the permission `proxmox.guest.power` for the guest that is
  shown; a policy may allow it for some guests only. Users without it do
  not see the menu, and the backend rejects their requests. **Without a
  permission policy Backstage allows everything, so every signed-in user who
  can see a guest can then stop it.** See the
  [backend README](../proxmox-backend/README.md#power-api) for a policy
  example and for what is audited.
- Templates, nodes, instances and groups as a whole have no power menu.
- The Proxmox connection needs the `VM.PowerMgmt` privilege on the guests.

## Scaffolder integration

### Form fields for templates

Scaffolder templates can let the user pick what Proxmox has instead of
typing its name. The plugin provides eight form fields; with the scaffolder
and this plugin installed there is nothing to set up.

| `ui:field`                | Offers                                     | Value (`type: string` or `number`) |
| ------------------------- | ------------------------------------------ | ---------------------------------- |
| `ProxmoxConnectionPicker` | The configured connections                 | Title of the connection            |
| `ProxmoxNodePicker`       | The nodes                                  | Name of the node                   |
| `ProxmoxVmPicker`         | The virtual machines that are no templates | VMID                               |
| `ProxmoxContainerPicker`  | The containers that are no templates       | VMID                               |
| `ProxmoxTemplatePicker`   | The guests that are templates, to clone    | VMID                               |
| `ProxmoxStoragePicker`    | The storages                               | Name of the storage                |
| `ProxmoxPoolPicker`       | The resource pools                         | Id of the pool                     |
| `ProxmoxOsTemplatePicker` | The container templates on the storages    | Volume id, as `ostemplate` takes   |

```yaml
parameters:
  - title: Where?
    required: [node, ostemplate]
    properties:
      connection:
        title: Connection
        type: string
        ui:field: ProxmoxConnectionPicker
      node:
        title: Node
        type: string
        ui:field: ProxmoxNodePicker
        ui:options:
          connectionField: connection # the nodes of the connection chosen above
      ostemplate:
        title: OS template
        type: string
        ui:field: ProxmoxOsTemplatePicker
        ui:options:
          connectionField: connection
          nodeField: node
      storage:
        title: Storage
        type: string
        ui:field: ProxmoxStoragePicker
        ui:options:
          connectionField: connection
          nodeField: node
          content: [rootdir] # where the volume of a container can live
```

**Narrowing.** Without options a field offers everything of all
connections, each option with its connection. `ui:options` limit it, to a
fixed value or to what another field of the form holds:

| Option                    | For                            | Offers only                                                             |
| ------------------------- | ------------------------------ | ----------------------------------------------------------------------- |
| `connection`              | all but the connection picker  | What the connection with this title, host or URL has                    |
| `connectionField`         | all but the connection picker  | What the connection chosen in the field of this name has                |
| `node`, `nodeField`       | guests, storages, OS templates | What is on that node; for storages and OS templates, what the node has  |
| `tags`                    | guests                         | The guests with at least one of these tags, without regard to case      |
| `pool`, `poolField`       | guests                         | The guests of that resource pool                                        |
| `guestType`               | `ProxmoxTemplatePicker`        | The templates of virtual machines (`vm`) or of containers (`container`) |
| `content`                 | `ProxmoxStoragePicker`         | The storages that hold one of these: `images`, `rootdir`, `backup`, …   |
| `storage`, `storageField` | `ProxmoxOsTemplatePicker`      | The templates on that storage                                           |

A field that is followed and still empty limits nothing. When the field it
follows changes and the pick is no longer offered, the pick is removed. So
is a value that is not on the list, a `default` of the template included.

**A pick with its address.** With `type: object` a field yields where the
pick is, so that one field can feed several inputs of a step:

```yaml
parameters:
  - title: Which virtual machine?
    required: [vm]
    properties:
      vm:
        title: Virtual machine
        type: object
        ui:field: ProxmoxVmPicker
        ui:options:
          tags: [dev] # optional
steps:
  - id: resize
    action: proxmox:update-vm-config
    input:
      connection: ${{ parameters.vm.connection }}
      node: ${{ parameters.vm.node }}
      vmid: ${{ parameters.vm.vmid }}
      cores: 4
```

| Field                                | Value with `type: object`            |
| ------------------------------------ | ------------------------------------ |
| Node                                 | `connection`, `node`                 |
| Virtual machine, container, template | `connection`, `node`, `vmid`, `name` |
| Storage                              | `connection`, `storage`              |
| Pool                                 | `connection`, `pool`                 |
| OS template                          | `connection`, `storage`, `volid`     |

`connection` is the title of the connection. A field that follows another
one of the type `object` takes the part it needs from it, and its
connection.

**What the user may see.** The fields read the
[inventory API](../proxmox-backend/README.md#inventory-api) as the user, so
they need the `proxmox.inventory.read` permission and offer what it covers.
A user without it, or a backend that fails, gets the reason and a text field
in place of the list (not for `type: object`, which cannot be typed). An
instance or storage that cannot be read is named below the field, and the
rest is offered. A field does not check anything at run time: whether the
pick still exists is for the action to say.

The fields are the extensions `scaffolder-form-field:proxmox/connection-picker`,
`…/node-picker`, `…/vm-picker`, `…/container-picker`, `…/template-picker`,
`…/storage-picker`, `…/pool-picker` and `…/os-template-picker`. They are for
the new frontend system; the self-service templates in
[`examples/proxmox-templates/self-service`](../../examples/proxmox-templates/self-service)
use them.

## Search integration

With the search plugin and
[`@backstage-community/plugin-search-backend-module-proxmox`](../search-backend-module-proxmox/README.md)
installed, Proxmox instances, nodes, virtual machines and containers are
found on the search page. This plugin shows them there as what they are —
name, kind and id, node and instance, status and tags — with a link to their
page on the Proxmox page. The item is the extension
`search-result-list-item:proxmox`; nothing has to be configured.

## Development

`yarn start` in the [workspace](../../README.md) runs the frontend and the
backend against a local Proxmox instance, with ingested and hand-annotated
example entities.
