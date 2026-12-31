# Proposal

## Why

The Proxmox views show that a virtual machine is stopped or misbehaving, but to do something about it people have to leave Backstage, find the guest in the Proxmox web interface and have an account there. The backend can already start, stop and reboot guests for software templates; the views cannot.

## What Changes

- **Power permission:** a new permission `proxmox.guest.power` decides who may change the power state of a virtual machine or container from the views. Nobody needs it to read anything.
- **Power API (backend):** new `POST` endpoints start, shut down, reboot or stop the guest of a catalog entity, a member of an entity's guest group, or a guest addressed by instance and id. Each needs the power permission, plus what reading that guest needs (catalog access, or the inventory permission). The backend waits a few seconds for the Proxmox task, so that immediate failures are reported, and writes an audit event for every attempt.
- **Power menu (frontend):** the entity card, the "Proxmox" tab (for a single guest and for an opened member of a group) and the guest page of the Proxmox page gain a "Power" menu with Start, Shut down, Reboot and Stop. Entries that make no sense in the current state are disabled; templates have no menu; users without the permission do not see it.
- **Confirmation:** shutting down, rebooting and stopping ask for confirmation first, naming the guest; stopping warns that it is like pulling the plug.
- **Feedback:** the view says whether the request finished or is still running and reads the details again; a failure is explained in place with Proxmox's reason.

The existing actions for templates and the read-only endpoints are unchanged.

## Capabilities

### New Capabilities

- `proxmox/guest-power`: changing the power state of a virtual machine or container from the Backstage views: the permission, the API and its access rules, what is audited, and the menu, confirmation and feedback in the frontend.

### Modified Capabilities

None. The details, history and inventory endpoints stay read-only; the new endpoints are separate.

## Impact

- `@backstage-community/plugin-proxmox-common`: new permission and types for power requests (minor).
- `@backstage-community/plugin-proxmox-backend`: three `POST` routes, a power service, audit events (minor). First write access outside the actions: installations that want the views read-only simply do not grant the permission.
- `@backstage-community/plugin-proxmox`: power menu, confirmation dialog, new API client methods (minor).
- Proxmox privileges: the connection needs `VM.PowerMgmt` on the guests for this feature; without it Proxmox rejects the request and the view shows why.
- Permission policies: without a policy Backstage allows everything, so adopters with no policy get the menu for every signed-in user; the READMEs say so and show how to deny it.
