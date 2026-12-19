# inventory-page Specification

## Purpose

Defines the Proxmox page of a Backstage app built on the new frontend system: how it is reached, the lists of instances, nodes and guests across all configured Proxmox VE instances, their filter bar, the detail pages of single resources, and how the page behaves without permission, while loading and on failure.

## Requirements

### Requirement: The page is part of the main navigation

The frontend plugin SHALL contribute a page at the path `/proxmox`, with the title "Proxmox" and an icon, as an extension of the new frontend system, so that it appears in the app's main navigation without changes to app code. Adopters SHALL be able to disable the page or change its path in the app configuration.

#### Scenario: Installed in an app

- **WHEN** the plugin is installed in an app that discovers its features
- **THEN** the main navigation has a "Proxmox" item that opens the page

#### Scenario: Adopter disables the page

- **WHEN** the page extension is disabled in the app configuration
- **THEN** the navigation item and the page are gone and the entity card and tab keep working

### Requirement: The page requires the inventory permission

The page SHALL show that the user is not allowed to view the Proxmox inventory, instead of an error, when the backend rejects a request of the page as not allowed, SHALL NOT show inventory data then, and SHALL NOT repeat the request on its own. A user whose permission is limited to some resources SHALL see the lists with those resources and a note that only a part is listed, and the message on the pages of resources outside them.

#### Scenario: User without the permission

- **WHEN** a user for whom the permission is denied opens the page or one of its detail pages
- **THEN** a message says they are not allowed to view the Proxmox inventory, and no inventory data is shown

#### Scenario: User with the permission

- **WHEN** a user for whom the permission is allowed opens the page
- **THEN** the lists are shown

#### Scenario: Limited permission

- **WHEN** a user who may view only the guests of one pool opens the page, and then the page of a node
- **THEN** the lists show those guests and a note that only a part of the inventory is listed, not that no instance is configured, and the node page says that they are not allowed to view it

### Requirement: The page lists instances, nodes and guests across all instances

The page SHALL have four list views that the user can switch between, each with its own URL: instances, nodes, storages, and virtual machines and containers. Each view SHALL show the resources of all configured instances together. Opened without a view, the page SHALL show the overview.

#### Scenario: Instances view

- **WHEN** the instances view is shown with two configured instances
- **THEN** it lists both with connection title, address, version, cluster name, the number of nodes and online nodes, and the number of virtual machines and containers

#### Scenario: Nodes view

- **WHEN** the nodes view is shown
- **THEN** it lists the nodes of all instances with name, instance, status, CPU and memory usage and uptime

#### Scenario: Storages view

- **WHEN** the storages view is shown
- **THEN** it lists the storages of all instances with name, type, contents, status, instance, nodes and usage, and marks shared storages

#### Scenario: Guests view

- **WHEN** the guests view is shown
- **THEN** it lists the virtual machines and containers of all instances with id, name, type, instance, node, status, tags, CPU and memory, and marks templates

#### Scenario: Default view

- **WHEN** the page is opened at `/proxmox`
- **THEN** the overview is shown

#### Scenario: No instance configured

- **WHEN** no Proxmox connection is configured
- **THEN** the page says so and explains where connections are configured

### Requirement: Lists can be filtered

The nodes and guests views SHALL have a filter bar. Nodes SHALL be filterable by instance and status and by a text search over the name. Guests SHALL be filterable by instance, node, type, status and tags and by a text search over name and id. Filters SHALL combine, the options of each filter SHALL come from the loaded inventory, and the number of shown and total resources SHALL be visible. The active filters SHALL be part of the URL.

#### Scenario: Combining filters

- **WHEN** the user selects the status `stopped` and the tag `prod` in the guests view
- **THEN** only guests that are stopped and carry the tag `prod` are listed

#### Scenario: Several values of one filter

- **WHEN** the user selects the tags `prod` and `web`
- **THEN** guests carrying at least one of the two tags are listed

#### Scenario: Node filter follows the instance filter

- **WHEN** the user has selected one instance
- **THEN** the node filter offers only the nodes of that instance

#### Scenario: Text search

- **WHEN** the user types `web` in the search of the guests view
- **THEN** only guests whose name or id contains `web` are listed

#### Scenario: Shareable filters

- **WHEN** the user copies the URL with active filters and opens it in a new tab
- **THEN** the same view with the same filters is shown

#### Scenario: Nothing matches

- **WHEN** no resource matches the filters
- **THEN** the list says that nothing matches and offers to clear the filters

### Requirement: Lists can be sorted and are paginated

The lists SHALL be sortable by their columns and SHALL be paginated when they are long.

#### Scenario: Sorting by memory

- **WHEN** the user sorts the guests view by memory
- **THEN** the guests are ordered by their memory across all instances

#### Scenario: Many guests

- **WHEN** the filtered list has more guests than fit on one page
- **THEN** the list is paginated and filters apply to all guests, not only the shown page

### Requirement: Every resource can be inspected

Every row SHALL lead to a detail page of that instance, node or guest with its own URL. The detail page SHALL show the same details as the entity "Proxmox" tab shows for that kind of resource, a link to the resource in the Proxmox web interface, and a way back to the list. This SHALL work for resources no catalog entity refers to.

#### Scenario: Guest without a catalog entity

- **WHEN** the user opens a guest that no catalog entity refers to
- **THEN** its status, usage, settings, disks or mount points, network devices and complete configuration are shown

#### Scenario: Node

- **WHEN** the user opens a node
- **THEN** its status, versions, usage and its guests are shown, and each guest leads to its detail page

#### Scenario: Instance

- **WHEN** the user opens an instance
- **THEN** its version, cluster name, counts and its nodes are shown, and each node leads to its detail page

#### Scenario: Direct link

- **WHEN** the URL of a detail page is opened directly
- **THEN** that detail page is shown

#### Scenario: Resource that does not exist

- **WHEN** the URL names a guest that does not exist
- **THEN** the page states that the guest was not found on the connection

### Requirement: Resources link to their catalog entities

Lists and detail pages SHALL link to the catalog entities that refer to a resource, and SHALL make visible which resources have none.

#### Scenario: Guest with an entity

- **WHEN** a guest is referenced by a catalog entity
- **THEN** its row and its detail page link to that entity's page

#### Scenario: Guest with two entities

- **WHEN** two entities refer to a guest
- **THEN** both are linked

#### Scenario: Guest without an entity

- **WHEN** no entity refers to a guest
- **THEN** its row shows that it is not in the catalog

### Requirement: Data is loaded on demand and can be refreshed

The page SHALL load the inventory when it is shown, SHALL show a loading placeholder until the first result arrives, SHALL offer a refresh control, and SHALL refresh automatically while it is visible: the lists every 30 seconds, the detail page of a resource every 5 seconds. While refreshing, the last result, the filters, the sorting and the current page SHALL stay as they are.

#### Scenario: First load

- **WHEN** the page is opened and the inventory has not arrived
- **THEN** a loading placeholder is shown

#### Scenario: Refresh keeps the view

- **WHEN** the inventory is refreshed while filters are active
- **THEN** the list updates in place and the filters stay active

#### Scenario: Detail page refreshes quickly

- **WHEN** the detail page of a guest has been visible for 5 seconds
- **THEN** its details are read again

#### Scenario: Lists refresh slowly

- **WHEN** a list has been visible for 5 seconds
- **THEN** the inventory has not been read again

### Requirement: Failures are shown without hiding what works

When one instance cannot be read, the page SHALL show the resources of the other instances and SHALL state which instance failed and why. When the inventory cannot be read at all, the page SHALL show the reason and a way to retry.

#### Scenario: One instance unreachable

- **WHEN** one of two instances cannot be reached
- **THEN** the lists show the resources of the other, a notice names the unreachable instance and the reason, and the instances view marks it as failed

#### Scenario: Backend not available

- **WHEN** the backend does not answer
- **THEN** the page shows an error and a retry instead of loading forever

### Requirement: The page uses Backstage UI

The page SHALL be built from Backstage UI components, SHALL follow the app's theme in light and dark mode, and SHALL present values in the same units as the entity views.

#### Scenario: Dark mode

- **WHEN** the app is switched to dark mode
- **THEN** the lists, the filter bar and the detail pages follow the dark theme

### Requirement: Storages show how full they are

The storages view SHALL show the usage of each storage as a bar with the percentage, with the used and total size available, and SHALL be sortable by how full the storages are. A storage without sizes SHALL be shown without a bar. The view SHALL be filterable by instance, node and status and by a text search over the name; the node filter SHALL keep a shared storage when any of its nodes is selected.

#### Scenario: Fullest first

- **WHEN** the user sorts the storages view by usage, descending
- **THEN** the storage with the highest share of used space is listed first

#### Scenario: Storage without sizes

- **WHEN** a storage reports no sizes
- **THEN** its row shows that the usage is unavailable instead of an empty bar

#### Scenario: Node filter and shared storages

- **WHEN** the user selects the node `pve2` and the shared storage `nfs` is reported by `pve1` and `pve2`
- **THEN** `nfs` is listed together with the local storages of `pve2`

#### Scenario: Backend without storages

- **WHEN** the backend plugin is older and its inventory carries no storages
- **THEN** the storages view is empty and the other views work as before

### Requirement: Reports are a tab of the page

The Proxmox page SHALL offer "Reports" as a tab next to its lists, with a path of its own below the page, `reports`.

#### Scenario: Open the tab

- **WHEN** the user selects "Reports"
- **THEN** the path ends in `/reports` and the reports are shown instead of a list

#### Scenario: Direct link

- **WHEN** the user opens `/proxmox/reports`
- **THEN** the "Reports" tab is selected

### Requirement: Capacity is a tab of the page

The Proxmox page SHALL offer "Capacity" as a tab next to its lists, with a path of its own below the page, `capacity`.

#### Scenario: Selecting the tab

- **WHEN** the user selects "Capacity"
- **THEN** the path ends in `/capacity` and the capacity is shown instead of a list

#### Scenario: Opening the path

- **WHEN** the user opens `/proxmox/capacity`
- **THEN** the "Capacity" tab is selected

### Requirement: Maintenance is a tab of the page

The Proxmox page SHALL offer "Maintenance" as a tab next to its lists, with a path of its own below the page, `maintenance`.

#### Scenario: Selecting the tab

- **WHEN** the user selects "Maintenance"
- **THEN** the path ends in `/maintenance` and the maintenance view is shown instead of a list

#### Scenario: Opening the path

- **WHEN** the user opens `/proxmox/maintenance`
- **THEN** the "Maintenance" tab is selected

### Requirement: Overview is a tab of the page

The page SHALL have a first tab "Overview" at `/proxmox/overview` that summarises everything in the inventory the user may see, across all instances, without further requests. It SHALL follow the loading, refreshing and failure behaviour of the lists, and SHALL say when the user sees a part of the inventory only.

#### Scenario: Selecting the tab

- **WHEN** the user selects "Overview"
- **THEN** the address becomes `/proxmox/overview` and the summary and the node cards are shown

#### Scenario: Opening the path

- **WHEN** `/proxmox/overview` is opened directly
- **THEN** the overview is shown with its tab selected

#### Scenario: One instance unreachable

- **WHEN** one of two instances cannot be read
- **THEN** the overview shows what the other reports, counts 1 of 2 instances as reachable, and names the failed one

#### Scenario: Limited permission

- **WHEN** the permission of the user covers a part of the inventory
- **THEN** the figures are about that part, and the page says so

### Requirement: The overview shows summary cards

The overview SHALL show one card each for: nodes online of all nodes, virtual machines running of all, containers running of all, CPU in use, memory in use, storage used, and instances reachable of all. Templates SHALL NOT be counted as guests, and each storage SHALL be counted once. A figure nothing reports SHALL be shown as unavailable, not as zero. The cards for nodes, guests, storage and instances SHALL link to their lists.

#### Scenario: Guests running

- **WHEN** three containers exist and two run, and three virtual machines exist and one runs
- **THEN** the cards say "2 / 3" containers and "1 / 3" virtual machines running

#### Scenario: Node offline

- **WHEN** one of three nodes is offline
- **THEN** the card says "2 / 3" nodes online and is marked as a warning

#### Scenario: Templates

- **WHEN** a stopped template exists
- **THEN** it is in neither count

#### Scenario: Shared storage

- **WHEN** a shared storage is available on three nodes
- **THEN** its size and usage are counted once

#### Scenario: No usage figures

- **WHEN** no node reports its memory
- **THEN** the memory card says that the figure is not available

#### Scenario: Following a card

- **WHEN** the user selects the card of the containers
- **THEN** the guests list is opened, filtered to containers

### Requirement: The overview shows a card per node

Below the summary the overview SHALL show a card for every node with its name, its instance, its status with the status circle, its CPU, memory and root filesystem usage, its uptime, and how many of its guests run. Nodes that are not online SHALL come first, then by instance and name. The name SHALL link to the page of the node.

#### Scenario: Online node

- **WHEN** a node is online with 4 of 8 CPUs busy and 24 of 32 GiB memory used
- **THEN** its card shows a green circle with "online", and the usage of CPU, memory and root filesystem as bars with figures

#### Scenario: Offline node

- **WHEN** a node is offline
- **THEN** its card comes before those of the online nodes, shows a red circle with "offline", and shows its usage as unavailable

#### Scenario: Guests of the node

- **WHEN** a node has five guests of which three run
- **THEN** its card says that 3 of 5 guests run

#### Scenario: Opening a node

- **WHEN** the user selects the name on a node card
- **THEN** the page of that node is opened

#### Scenario: No nodes

- **WHEN** no instance is configured
- **THEN** the overview says so and explains where connections are configured, like the lists

### Requirement: The overview says what needs attention

The overview SHALL show a row "Needs attention" with one card each for the findings of the report, the nodes to maintain, and the storages running full, each linking to its tab. The cards SHALL be read when the overview is shown and again on refresh, but not periodically, each on its own: one that cannot be read SHALL say so without affecting the others or the rest of the overview.

#### Scenario: Findings

- **WHEN** the report has seven findings, of which four are guests without a backup job
- **THEN** the card says 7 findings, names the most frequent kinds with their counts, and links to the reports

#### Scenario: Nodes to maintain

- **WHEN** one node has a newer kernel installed than it runs and two nodes have updates pending
- **THEN** the card says that 1 node waits for a reboot and 2 have updates pending, and links to maintenance

#### Scenario: Storages running full

- **WHEN** one storage is 95 % full and another will be full in 12 days at its rate of growth
- **THEN** the card counts both and links to capacity

#### Scenario: Storage with room

- **WHEN** a storage is 40 % full and will be full in 200 days
- **THEN** it is not counted

#### Scenario: Nothing to do

- **WHEN** the report has no findings
- **THEN** its card says so and is not marked as a warning

#### Scenario: One part fails

- **WHEN** the maintenance cannot be read
- **THEN** its card says that it could not be read, and the other two cards and the rest of the overview are shown

#### Scenario: Still loading

- **WHEN** the capacity has not arrived
- **THEN** its card shows a placeholder while the rest of the overview is shown

#### Scenario: Refresh

- **WHEN** the user refreshes the overview
- **THEN** the three cards are read again

### Requirement: The overview shows the health of every instance

The overview SHALL show a card per instance with its title linking to its page, its health level with the status circle, its quorum, how many of its nodes are online, the state of its HA services, and the health of Ceph where it runs. The health SHALL be read per instance when the overview is shown and again on refresh, but not periodically. A card whose health cannot be read SHALL say so without affecting the others.

#### Scenario: Healthy cluster

- **WHEN** an instance has quorum, all nodes online and its HA services started
- **THEN** its card shows a green circle with "healthy", "quorate", the nodes online and the number of services

#### Scenario: Trouble

- **WHEN** an instance has a node offline and an HA service in the state `error`
- **THEN** its card shows "critical", names the offline node and the service with its state

#### Scenario: Standalone node

- **WHEN** an instance is a single node without a cluster
- **THEN** its card says that quorum is not needed, and shows no Ceph line

#### Scenario: Instance that could not be read

- **WHEN** the inventory could not read an instance
- **THEN** its card says so with the error, and its health is not requested

#### Scenario: Health refused

- **WHEN** the health of an instance cannot be read, for example because the user's permission does not cover the instance
- **THEN** its card says that the health could not be read, and the other cards are shown

#### Scenario: Opening an instance

- **WHEN** the user selects the title of a card
- **THEN** the page of that instance is opened

### Requirement: The overview names the top consumers

The overview SHALL list the five running guests that use the most CPU, ranked by cores in use, and the five that use the most memory, ranked by bytes in use, each with its name linking to its page, its node and its usage. Templates and guests that are not running SHALL NOT be listed. A list SHALL be left out when no running guest reports that usage.

#### Scenario: Ranked by cores in use

- **WHEN** a guest with 2 CPUs is at 90 % and a guest with 16 CPUs is at 50 %
- **THEN** the guest with 16 CPUs is listed first

#### Scenario: Ranked by memory in use

- **WHEN** a guest uses 1 of 2 GiB and another uses 8 of 64 GiB
- **THEN** the guest that uses 8 GiB is listed first

#### Scenario: More than five

- **WHEN** eight guests run
- **THEN** each list has five rows

#### Scenario: Stopped guest

- **WHEN** a guest is stopped
- **THEN** it is in neither list

#### Scenario: Nothing reported

- **WHEN** no running guest reports its usage
- **THEN** the section is not shown

#### Scenario: Opening a guest

- **WHEN** the user selects the name of a guest
- **THEN** the page of that guest is opened

### Requirement: Guests can be filtered by owner

The guests list SHALL offer a filter "Owner" with the owners that occur in the inventory and an entry "My teams and me", which SHALL select the guests owned by the signed-in user or by a group the user belongs to. The filter SHALL combine with the other filters and SHALL be part of the address as `owner`.

#### Scenario: My teams

- **WHEN** the user belongs to `group:default/team-a` and selects "My teams and me"
- **THEN** only guests owned by `group:default/team-a` or by the user are listed, and the address has `owner=mine`

#### Scenario: A named owner

- **WHEN** the user selects the owner `group:default/ops`
- **THEN** only guests owned by that group are listed

#### Scenario: Direct link

- **WHEN** `/proxmox/guests?owner=mine&status=running` is opened
- **THEN** the running guests of the user's teams are listed

#### Scenario: Backend without owners

- **WHEN** the backend does not report owners
- **THEN** the filter offers "My teams and me" only, and selecting it lists nothing

### Requirement: The overview counts the guests of the user's teams

The overview SHALL show a card "Owned by my teams" with how many of the guests owned by the signed-in user or their groups run, linking to the guests list filtered to them. The card SHALL be left out when the user owns no guest.

#### Scenario: Some guests

- **WHEN** the user's teams own three guests of which two run
- **THEN** the card says "2 / 3" and links to `/proxmox/guests?owner=mine`

#### Scenario: None

- **WHEN** the user's teams own no guest
- **THEN** the card is not shown

### Requirement: Refreshing asks for a fresh inventory

The refresh button of the Proxmox page SHALL ask the backend for a fresh inventory. The periodic refresh and the first read SHALL NOT.

#### Scenario: Refresh button

- **WHEN** the user selects the refresh button
- **THEN** the inventory is requested with `fresh=true`

#### Scenario: Periodic refresh

- **WHEN** the page reads the inventory again by itself
- **THEN** it is requested without `fresh`
