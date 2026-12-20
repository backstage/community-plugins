## Context

- The router gets the `auditor` core service and uses it in `handlePower` only: one `guest-power` event per request, with `request`, the action and the target in `meta`, then `success` with node and task id or `fail` with the error.
- All actions that act on one connection are registered through one wrapper in `actions/index.ts`, which already calls the permission guard before the action and `afterAction` after it. The five actions that read the inventory are registered separately and ask for their permissions themselves.
- All routes reach their permission decisions through `decideAccess` and `ensureCovered` (`service/access.ts`, `service/router.ts`), which throw a `NotAllowedError` that names the permission.
- An action has no HTTP request; the auditor takes `request` as optional. Who acts is in the credentials of the action context, which the auditor does not receive, so the event has to carry it.

## Goals / Non-Goals

**Goals:**

- One audit event for every change of Proxmox through the plugin, successful or not.
- A trace of every refusal, for reads too.
- Read auditing that an adopter can switch on without drowning the log.

**Non-Goals:**

- Auditing the periodic work of the backend itself (health checks, notifications, the entity provider): there is no caller.
- Auditing reads of usage history, tasks, health, reports, capacity and maintenance when they succeed. They are refused with a trace like everything else.
- A place to view the audit log. Where events go is the auditor's configuration.

## Decisions

- **Event ids name what happened to what**, in kebab-case without a plugin prefix: `guest-create` (create and clone), `guest-update`, `guest-power`, `guest-delete`, `guest-migrate`, `node-drain`, `pool-create`, `pool-update`, `pool-delete` for changes; `guest-fetch`, `guest-info-fetch` and `inventory-fetch` for the reads that can be audited; `access-denied` for a refused read that has no event of its own. A table next to the permission guards maps each action to its event id and severity, so a new action cannot be registered without deciding both; a test checks that every action that is not read-only has an entry.
- **Severity by what can be lost.** `high`: `guest-delete`, `node-drain`, `pool-delete`. `medium`: the other changes. `low`: reads and `access-denied` for reads. A refused change keeps the severity of the change.
- **The wrapper writes the events of the actions.** It creates the event before the permission guard, so a refusal fails the event, and settles it after the action. Alternative considered: an event in every action — nine places instead of one, and easy to forget.
- **`meta` carries what identifies the target and the caller**: `actionId` for an action (for example `proxmox:delete-vm`), `actor` (the user entity ref, or the subject of a service) for actions since there is no request, `connection`, `instance` when known, `node`, `vmid`, `pool`, the power or migration target, and on success the `taskId` the action reports. Never the whole input: a config update can hold a cloud-init password or SSH keys.
- **Refusals on routes are recorded in one place.** A refusal by a permission is an error that names its permission; an error handler at the end of the router writes a failed `access-denied` event with the permission, the route and what the path was about, and passes the error on. Routes that already have their own event (power) mark the response and write no second one. Alternative considered: a recorder handed to `decideAccess` and `ensureCovered` — every route would have to hand over its request, and a refusal thrown elsewhere would be missed.
- **Read auditing is off by default**, behind `proxmox.audit.reads`. When on, the guest details routes (by entity, by group member, by address), the guest-info routes, `GET /inventory` and the actions `get-vm`, `get-container`, `list-guests` and `wait-for-guest-addresses` write a `low` event.
- **The same read is recorded once per interval.** A small in-memory map keyed by user, event id and target remembers when it was last recorded; within `proxmox.audit.readsRepeatSeconds` (300 by default, `0` records every read) it is not recorded again. The entity tab reads every 5 seconds, which would otherwise be 720 events per hour and user. The map is per backend instance, so with several instances a read may be recorded once per instance; that is accepted. Refusals are never left out: the views stop polling after a refusal.
- **A failure to write an audit event does not fail the operation for reads, and does for changes before they start.** If the event of a change cannot be created, the change is not made; if settling it fails afterwards, that is logged, since Proxmox has already acted.

## Risks / Trade-offs

- More events in the audit log → changes are rare; reads are opt-in and bounded.
- `actor` in `meta` duplicates what the auditor derives from a request → only set for actions, where there is none.
- The dedupe map grows with users and targets → entries older than the interval are dropped when it is read, and it is capped.
- A refused read through the frontend is rare now that the views skip what is denied → the trace mostly shows direct API use, which is what it is for.
