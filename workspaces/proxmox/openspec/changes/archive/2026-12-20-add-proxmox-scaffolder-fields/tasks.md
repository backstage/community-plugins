# Tasks

## 1. Backend

- [x] 1.1 Common: types of the pool and OS template lists; `pool` as a resource kind. Node: `IS_KIND` accepts `pool`; tests
- [x] 1.2 Service that reads pools and OS templates, kept as long as the inventory and forgotten after an action; tests
- [x] 1.3 Routes `GET /inventory/pools` and `GET /inventory/os-templates`, guarded and filtered by the inventory permission; tests

## 2. Fields

- [x] 2.1 Add `@backstage/plugin-scaffolder-react` to `plugins/proxmox`; `getPools` and `getOsTemplates` in the API of the plugin
- [x] 2.2 `src/scaffolder/options.ts`: pure functions that turn the lists into the options of each picker, apply the narrowing (connection, node, tags, pool, content, storage), and build the value for a schema type; unit tests
- [x] 2.3 Shared picker component: loads, searchable, option text, required, cleared when no longer offered, reason and text fallback when the list cannot be read
- [x] 2.4 The eight fields with `createFormField`, their `ui:options` schemas, and `FormFieldBlueprint` extensions in `plugin.tsx`
- [x] 2.5 Component tests: kinds of guests, all nodes and both ways of narrowing, tags and pool, storages by content, OS templates by node and storage, following and clearing, plain and object values, not allowed, one instance down; a plugin test that the eight extensions are there

## 3. Templates

- [x] 3.1 Request templates: connection, node and pool pickers; template picker for the virtual machine; OS template and storage pickers for the container
- [x] 3.2 Resize and retire templates: one guest picker; retire takes the name from the pick
- [x] 3.3 Adapt `templates.test.ts`

## 4. Finish

- [x] 4.1 READMEs (routes, fields, options, values, an example), changesets, API reports
- [x] 4.2 Type check, lint, tests; open the forms in the dev app against the dev instance (forms only, nothing is run that changes it)
