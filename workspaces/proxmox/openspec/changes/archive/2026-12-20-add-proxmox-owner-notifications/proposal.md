# Proposal

## Why

The reports say which guests have no recent backup, and the drain action moves guests off a node before a reboot. Both are things the owning team wants to hear about, and today only somebody who opens the Proxmox page finds out. Since the inventory knows who owns a guest, the backend can tell them.

## What Changes

- **Notifications about missing backups.** On a schedule the adopter configures, the backend takes the "no recent backup" findings of the report, groups the guests by owner and sends each owner one Backstage notification that names their guests.
- **Notifications about a drain.** When `proxmox:drain-node` is about to move guests, the owners of those guests are told which of their guests move, before the first one does.
- **Guests nobody owns** go to a fallback owner, if one is configured; otherwise nobody is told and the run says how many there were.
- All of it is **off by default** and configured under `proxmox.notifications`. Notifications are sent through the Backstage notifications service, so they appear wherever the adopter delivers those (the notifications page, e-mail, Slack).

## Capabilities

### New Capabilities

- `proxmox/notifications`: telling owners about their guests.

### Modified Capabilities

None.

## Impact

- `@backstage-community/plugin-proxmox-backend` (minor): new dependency `@backstage/plugin-notifications-node`, a config schema for `proxmox.notifications`, a scheduled task when a schedule is configured. Without that configuration nothing changes.
- Adopters who turn it on need the notifications backend plugin installed.
- The scheduled run reads the report with the backend's own credentials: one inventory read and the backup listings per instance, as often as the schedule says.
