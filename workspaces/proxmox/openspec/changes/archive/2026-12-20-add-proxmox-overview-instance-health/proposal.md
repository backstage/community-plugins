# Proposal

## Why

The overview counts nodes and guests, but the first question of an administrator is about the cluster: does it have quorum, are the HA services where they should be, is Ceph healthy? That is on the page of each instance, one click and one instance at a time.

## What Changes

- The overview gets a section **"Instances"** with a card per instance: its title (linking to its page), the overall health level with the status circle, quorum, nodes online, high availability and — where it runs — Ceph, presented as on the page of the instance.
- The health of each instance is read when the overview is shown and with the refresh control, each instance on its own. An instance that could not be read at all says so without being asked; one whose health cannot be read says so on its card.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/inventory-page`: the instance cards of the overview.

## Impact

- `@backstage-community/plugin-proxmox` (minor). No backend change: the cards use the health endpoint of the instance page.
- Opening the overview issues one health request per instance, which reads cluster, HA and Ceph status and the pending updates of every node.
