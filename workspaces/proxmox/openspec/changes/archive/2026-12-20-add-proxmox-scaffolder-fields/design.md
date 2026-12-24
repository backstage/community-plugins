# Design

## Context

- The frontend plugin (`plugins/proxmox`) is on the new frontend system only. `src/plugin.tsx` lists its extensions (API, entity card and content, search result item, page). Its API (`proxmoxApiRef`) has `getInventory()`, which returns instances (`connectionTitle`, `instance` as host and port, `error`), nodes (`node`, `status`, `instance`, `connectionTitle`) and guests (`vmid`, `name`, `type`, `template`, `node`, `status`, `tags`, `instance`, `connectionTitle`).
- `@backstage/plugin-scaffolder-react/alpha` (installed in the workspace, not yet a dependency of the plugin) has `FormFieldBlueprint` (kind `scaffolder-form-field`, param `field: () => Promise<FormField>`) and `createFormField({ name, component, validation?, schema? })`. The scaffolder plugin collects these extensions from any installed plugin.
- A field component receives `formData`, `onChange`, `schema`, `uiSchema`, `required`, `rawErrors` and `formContext.formData` (the values of the whole form), which is what lets one field follow another.
- The actions take `connection` (title, host or URL; optional with one connection), `node` (string) and `vmid` (number) as separate inputs.
- The plugin's dev app already loads the scaffolder, and the dev backend registers the example templates.

## Goals / Non-Goals

**Goals:** pick connections, nodes, virtual machines, containers, guest templates, storages, pools and container OS templates; narrow by connection, node, tag, pool, content and storage from the template; work for a single connection without ceremony.

**Non-Goals:** ISO images; downloading templates; support for the old frontend system (`createScaffolderFieldExtension`); changing the 25 per-action templates.

## Decisions

- **In the frontend plugin, not a package of its own.** The fields need the plugin's API and nothing else; a separate package would be one more thing to install for five small components. Cost: `@backstage/plugin-scaffolder-react` becomes a dependency. The extensions are lazy (`field: () => import(...)`), so the page pays nothing for them.
- **Pools and OS templates get routes next to the inventory**, `GET /inventory/pools` and `GET /inventory/os-templates`, served by one new service. Pools are `GET /pools` of each connection. OS templates are `GET /nodes/<node>/storage/<storage>/content?content=vztmpl` for every storage of the inventory whose content includes `vztmpl`, asked once on an online node that has it (a shared storage once). Both answers are kept for as long as the inventory is (`proxmox.inventory.cacheSeconds`) and forgotten after an action. A connection or storage that cannot be read is named in `unavailable`; the rest is listed. Not put into `GET /inventory` itself: that would add a request per template storage to every load of the Proxmox page.
- **The inventory permission guards both**, as they show a part of what the inventory shows. A conditional decision filters: a pool is the resource `{ kind: 'pool', instance, pool }` — a new kind, so that `IS_IN_POOL` ("the guests of team-a") also lets its holder pick that pool, and `IS_KIND` can name pools; an OS template is decided as its storage (`kind: 'storage'`). Alternative considered: a separate permission for template users who may not see the inventory — rejected for now; the text fallback covers them.
- **Storages come from the inventory**, which already lists them with content and nodes.
- **One component, eight fields.** A shared `ProxmoxPicker` takes "what to list" (connections, nodes, guests by kind, storages, pools, OS templates) and renders a searchable select from `@backstage/ui`; the eight fields are thin wrappers. One hook reads the inventory once per form field mount; with the backend's shared read (10 seconds) five fields on one page cost one read of Proxmox.
- **Narrowing by option, fixed or following.** `connection` / `node` fix a value in the template; `connectionField` / `nodeField` name a sibling field, read from `formContext.formData`. A followed field may hold a string or an object pick (its `connection` / `node` is used). A connection is matched by title or host, as the actions do. In the same way: `tags` (a list; a guest with any of them, without regard to case), `pool` / `poolField` for guests, `content` (a list; a storage that holds any) for storages, and `storage` / `storageField` for OS templates. A node narrows storages and OS templates to those the node has. The template picker also takes `guestType` (`vm` or `container`), added while writing the request template: only a virtual machine template can be cloned into a virtual machine.
- **The schema type chooses the value.** `type: string` / `number` yields what the action input takes, so a picker can replace a text field without touching the steps. `type: object` yields the address, so one field can feed `connection`, `node` and `vmid` of a step (`${{ parameters.vm.node }}`). The plain values: connection title, node name, VMID, storage name, pool id, and for an OS template its volume id (`local:vztmpl/debian-12…tar.zst`), which is what `ostemplate` takes. The object values add `connection`, and `storage` for an OS template. Alternative considered: always an object — rejected, because it forces every template to change its steps. Alternative: always plain — rejected, because a VMID alone does not say which node, and asking for the node next to it is the text field problem again.
- **`connection` in a pick is the title**, which every action accepts and which reads well on the review page.
- **Stale picks are cleared, not kept.** When narrowing changes and the pick is no longer offered, the value is removed, so the form cannot submit a node of another connection.
- **Free text as the fallback.** A field that cannot load its options shows the reason and a text input (a number input for a VMID). A template must stay usable for somebody who may run it and may not read the inventory. Object-typed pickers cannot fall back to text; they show the reason and stay empty.
- **Validation in the field:** required, and for plain values that the type matches. Whether the thing still exists is the action's to say at run time.
- **Templates:** request templates use connection → node (following), the pool picker, and, for the virtual machine, the template picker (following both); the container request picks its OS template and its storage (`content: [rootdir]`). Resize and retire use one object-typed guest picker; retire passes `expectedName` from the pick.
- **`templates.test.ts`** today reads parameters as flat names used as `parameters.<name>`; object picks are used as `parameters.<name>.<part>`, which the same check covers. The checks for retire (`name` required) change to the pick.

## Risks / Trade-offs

- **`FormFieldBlueprint` is an alpha API** of the scaffolder. → The fields are isolated in `src/scaffolder/`; a change there touches one folder.
- **Large estates:** a picker lists every guest. → Searchable, and narrowing by connection and node; no paging in this change.
- **The select of `@backstage/ui` may not fit** a searchable list with secondary text inside a scaffolder form (which is Material UI). → Decide when building; the fallback is the Material UI `Autocomplete` the scaffolder's own pickers use, which is already in the app through the scaffolder.
- **Example templates now need the frontend plugin.** → Stated in the README; the per-action templates stay plain.

## Open Questions

- Narrowing guests by owner ("the machines of my team") would fit next to tags and pools; the inventory has the owners. Left for later.
