# Proposal

## Why

The instance views say what a Proxmox instance consists of and how busy it is, but not whether it is healthy. A cluster that lost quorum, a high-availability service stuck in "error", a Ceph pool that reports `HEALTH_WARN`, or nodes that are fifty package updates behind are what the people who run the platform want to see first, and today they see none of it without opening Proxmox on each cluster.

## What Changes

- **Health API (backend):** new read-only endpoints return the health of an instance: quorum and which nodes are online, the state of the high-availability services if any are defined, the health Ceph reports if the instance runs Ceph, and the number of pending package updates per node. Each part is read on its own; one that cannot be read is named in the answer and does not fail the others. The answer carries an overall level: ok, warning or critical.
- **"Health" card (frontend):** the instance views (the "Proxmox" tab of an entity that refers to an instance, and the instance page of the Proxmox page) show a "Health" card with the overall level and the four parts, saying what is wrong and where.

The card reads; it does not refresh the package lists of the nodes, fence, migrate or repair anything.

## Capabilities

### New Capabilities

- `proxmox/instance-health`: the health of a Proxmox instance: what the backend reads, how the parts add up to a level, who may read it, and where the frontend shows it.

### Modified Capabilities

None.

## Impact

- `@backstage-community/plugin-proxmox-common`: new types `ProxmoxInstanceHealth` and its parts (minor).
- `@backstage-community/plugin-proxmox-backend`: a service and two `GET` routes (minor). One read costs four requests to Proxmox plus one per node that is not offline.
- `@backstage-community/plugin-proxmox`: new API client methods and the "Health" card (minor).
- Proxmox privileges: quorum, high availability and Ceph need `Sys.Audit` on `/`. Proxmox lists pending updates only to a connection with `Sys.Modify` on the node; without it the card says that the updates are not known, and everything else works.
