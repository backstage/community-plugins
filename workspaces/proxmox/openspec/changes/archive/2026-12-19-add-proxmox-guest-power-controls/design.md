# Design

## Context

Reading goes through `createRouter` (entity routes by catalog access, inventory routes by `proxmox.inventory.read`) and `ProxmoxDetailsService`, which owns the Proxmox clients. Power changes exist only as actions (`set-vm-power-state`, `set-container-power-state`) that take a node and id and wait for the task with `waitForProxmoxTask`. The frontend has one permission check (`usePermission` on the inventory page) and no write requests yet; `ProxmoxClient` only has `get`.

## Goals / Non-Goals

**Goals:**

- Start, shut down, reboot, stop from the places a guest is shown, behind one permission.
- Requests that fail at once are reported; nothing blocks for minutes.

**Non-Goals:**

- Suspend, resume, reset, migration, snapshots; node power; power actions on a whole group or from table rows.
- Conditional permission rules (who may power which guest) — a later change.
- Following a task to its end in the browser.

## Decisions

1. **Permission** `proxmoxGuestPowerPermission` (`proxmox.guest.power`, action `update`) in the common package, added to `proxmoxPermissions`. A basic permission, like the inventory one.

2. **Routes.**

   - `POST /entities/:kind/:namespace/:name/power`
   - `POST /entities/:kind/:namespace/:name/guests/:vmid/power`
   - `POST /instances/:instance/guests/:vmid/power`

   Body `{ "action": "start" | "shutdown" | "reboot" | "stop" }`. The third route is not under `/inventory`, whose routes are specified as read-only; it still requires the inventory permission. Order of checks: user credentials, power permission, the action in the body, then entity/membership/inventory permission, so that invalid input is refused before anything is read. The router gets `express.json()` for these routes.

3. **`ProxmoxPowerService`** next to the other services: connects through `ProxmoxDetailsService.connect`, finds the guest in `/cluster/resources?type=vm` (type, node, template), posts to `/nodes/{node}/{qemu|lxc}/{vmid}/status/{action}`, then polls the task status for at most 10 seconds (every 500 ms, injectable clock for tests). Result: `{ action, type, vmid, name?, node, taskId, finished }`. A stopped task with an exit status other than `OK` throws; still running returns `finished: false`. Alternative considered: reuse `waitForProxmoxTask`; rejected because it treats a timeout as an error, and here it is the normal case for a shutdown.

4. **Auditing** with `coreServices.auditor`: one event `guest-power` per request with severity `medium` and meta `{ action, instance?, vmid?, entityRef? }`, created after authentication and completed with `success()` or `fail({ error })`.

5. **Frontend API:** `setEntityGuestPower(entityRef, action, vmid?)` (the id selects a member of a group) and `setGuestPower(instance, vmid, action)`; `ProxmoxClient` gains a `post`.

6. **`usePowerControl(details, send, refresh)`** returns two nodes: the menu (Backstage UI `MenuTrigger`/`Menu`/`MenuItem` on a "Power" button, with entries that cannot be chosen greyed out by the plugin, as Backstage UI does not style them, hidden without the permission, for templates and for anything that is not a guest) and the feedback (a confirmation `Dialog` and a dismissible `Alert` with the outcome). The card puts the menu in its header actions, the tab and the guest page in the header's actions; the feedback goes above the details. Alternative considered: separate buttons in the header; rejected, four buttons do not fit a card, and one control everywhere is easier to learn.

7. **Enabled entries:** Start when `status === 'stopped'`; Shut down, Reboot and Stop otherwise. The backend does not second-guess the state; Proxmox rejects what is impossible and the reason is shown.

## Risks / Trade-offs

- [Installations without a permission policy allow everything] → documented prominently, with a policy example that denies `proxmox.guest.power`.
- [A user can stop a production guest by entity access alone once the permission is granted to them] → confirmation dialog, audit event; finer rules are planned as conditional permissions.
- [The view says "requested" and the task fails later] → the status in the view keeps refreshing every 5 seconds (30 on the card), and the task is visible in Proxmox; documented.
- [The connection token used for reading may lack `VM.PowerMgmt`] → Proxmox answers 403, which the client maps to a not-allowed error naming the connection.
