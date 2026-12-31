# Design

## Context

The guest views read details (5 s), usage history and guest information (60 s) through one route per way of addressing a guest. Proxmox offers: `GET /nodes/{node}/{qemu|lxc}/{vmid}/snapshot` (with a pseudo entry `current`), `GET /nodes/{node}/storage?content=backup` and `GET /nodes/{node}/storage/{storage}/content?content=backup&vmid={vmid}`, and `GET /cluster/backup-info/not-backed-up`. All verified against the dev instance (Proxmox VE 8) with the read-only token.

## Goals / Non-Goals

**Goals:** answer "can I roll back, when was the last backup, is it scheduled" per guest; show guests without a backup job in the inventory.

**Non-Goals:** creating, rolling back or deleting snapshots; starting or restoring backups; the result of single backup runs (a job over several guests is one Proxmox task without a guest id; the task history change covers tasks); last backup time for every guest of the inventory (one content listing per node and storage); which job covers a guest.

## Decisions

1. **One `protection` endpoint per address** (`/entities/…/protection`, `/entities/…/guests/:vmid/protection`, `/inventory/instances/:instance/guests/:vmid/protection`) returning `ProxmoxGuestProtection`: `{ type, vmid, name?, template, snapshots, backups, backupJob?, warnings }`. Snapshots and backups belong to the same question and the same place in the view; one response keeps the card of the entity to one extra request. The three guest routes of guest information and protection are registered by one helper in the router.

2. **`ProxmoxGuestProtectionService`** locates the guest in `/cluster/resources?type=vm`, then reads in parallel: snapshots; backup storages and, per enabled and active storage, its archives of the guest; the not-backed-up list. Each of the three is caught on its own and becomes an entry of `warnings` (`{ part: 'snapshots' | 'backups' | 'backup-job', message }`, a failing storage is named in the message). Copies of an archive in several storages are listed once per storage: they are separate copies.

3. **Types:** `ProxmoxGuestSnapshot { name, time?, description?, parent?, withMemory? }`, `ProxmoxGuestBackup { volumeId, storage, time, size?, format?, notes?, protected?, verification? }`, times in seconds since the epoch as Proxmox reports them. `backupJob` is `false` when Proxmox lists the guest as not backed up, `true` when it does not, absent when unknown.

4. **Inventory:** `readInstance` adds `/cluster/backup-info/not-backed-up`, caught like `/cluster/status`; guests that are no templates get `backupJob`. Templates are left out because they are not meant to be backed up by a schedule, and a warning on each would be noise.

5. **Frontend:** `useGuestProtection(details, fetch)` polls every 60 seconds for any guest (snapshots and backups do not depend on its status). `GuestProtection` renders the two cards below each other (side by side their columns cut dates and notes off) and is passed to `GuestDetails` below the guest system; the backups card shows the newest ten and says how many older ones there are. The entity card gets a "Last backup" row (`formatAge`: "3 hours ago", with the date as title) and the warning text. Guests list: column "Backup job" with "none" in the warning colour, sortable.

## Risks / Trade-offs

- [A storage with very many archives] → the request filters by guest id on the Proxmox side.
- [A guest that moved to another node has archives on local storages of the old node] → only storages of the current node are listed; documented.
- [`not-backed-up` needs `Sys.Audit` on `/`] → missing coverage is reported as unknown, never as "no job".
