---
'@backstage-community/plugin-proxmox': minor
---

Added form fields for scaffolder templates that let users pick what Proxmox has instead of typing it: `ProxmoxConnectionPicker`, `ProxmoxNodePicker`, `ProxmoxVmPicker`, `ProxmoxContainerPicker`, `ProxmoxTemplatePicker`, `ProxmoxStoragePicker`, `ProxmoxPoolPicker` and `ProxmoxOsTemplatePicker`. A template can narrow a field to a connection, node, pool, storage, tags or kind of content, either fixed or following another field of the form. They are available as soon as the plugin and the scaffolder are installed, and need the `proxmox.inventory.read` permission.
