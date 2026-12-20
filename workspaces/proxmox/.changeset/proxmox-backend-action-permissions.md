---
'@backstage-community/plugin-proxmox-backend': minor
'@backstage-community/plugin-proxmox-common': minor
---

**BREAKING**: the actions that change Proxmox now require a permission of whoever invokes them, where they used to act with the rights of the Proxmox connection for anybody who could start a template:

- `proxmox.guest.create` for `proxmox:create-vm`, `proxmox:clone-vm` and `proxmox:create-container`
- `proxmox.guest.update` for `proxmox:update-vm-config` and `proxmox:update-container-config`
- `proxmox.guest.power` for `proxmox:set-vm-power-state` and `proxmox:set-container-power-state`
- `proxmox.guest.delete` for `proxmox:delete-vm` and `proxmox:delete-container`
- `proxmox.guest.migrate` for `proxmox:migrate-vm`, `proxmox:migrate-container` and `proxmox:drain-node`
- `proxmox.pool.manage` for `proxmox:create-pool`, `proxmox:update-pool` and `proxmox:delete-pool`

Nothing changes while no permission policy is installed, or when your policy allows by default. If your policy denies permissions it does not know, templates and agents that use these actions fail with a not-allowed error until the policy allows the permissions above for the users who run them. All of them are permissions of the `proxmox-resource` type, exported by `@backstage-community/plugin-proxmox-common`, and can be answered with the existing conditions, for example to let a team change only the guests of its pool.
