## 1. Events of the actions

- [x] 1.1 Add a table that gives every action that is not read-only its event id and severity, next to the permission guards, and a helper that picks the identifying fields (`actionId`, `actor`, `connection`, `node`, `vmid`, `pool`, target) from an action input
- [x] 1.2 Create the event in the action wrapper of `actions/index.ts` before the permission guard, settle it as succeeded (with `taskId`) or failed after the action, and pass the auditor from `plugin.ts`
- [x] 1.3 Tests: every writing action has an entry; a successful, a refused and a failed action record the right event, severity and fields; a config update leaks no cloud-init value

## 2. Refusals

- [x] 2.1 Let every refusal name its permission, and have the router write a failed `access-denied` event with the permission, the route and the target in one error handler, except where the route has its own event
- [x] 2.2 Record refusals of the reading actions and of the actions that read the inventory
- [x] 2.3 Tests: a denied and a not-covered read on entity and inventory routes leave one failed event; a refused power request leaves only its `guest-power` event

## 3. Reads

- [x] 3.1 Add `proxmox.audit.reads` and `proxmox.audit.readsRepeatSeconds` to `config.d.ts` and read them in `plugin.ts`
- [x] 3.2 Add the recorder for reads with the per-caller repeat interval, bounded in size, and use it for the guest details routes, the guest-info routes, `GET /inventory` and the actions `get-vm`, `get-container`, `list-guests` and `wait-for-guest-addresses`
- [x] 3.3 Tests: nothing is recorded when off; one event per interval, caller and target when on; every read with `0`; other reads are not recorded

## 4. Finish

- [x] 4.1 Document the audit events in the backend README: event ids, severities, fields, the two configuration keys and what is not audited
- [x] 4.2 Add a changeset for the backend plugin, and run the type check, lint, the tests and the API reports
