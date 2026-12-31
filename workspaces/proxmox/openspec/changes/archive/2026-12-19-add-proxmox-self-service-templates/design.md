# Design

## Context

The backend registers fourteen actions through the actions registry; `examples/proxmox-templates` has one single-step template per action (a test enforces the pairing and that parameters and inputs match the action schemas) and a `showcase` folder for chains. The templates are checked statically; nothing runs them in tests. `proxmox:create-vm` creates an empty machine. Actions report `connectionTitle`, not the host. The dev backend has the scaffolder but no source control integration.

## Goals / Non-Goals

**Goals:** a copyable golden path from "I need a machine" to a component whose "Proxmox" tab shows it; the missing clone action; templates that load and render in the dev app.

**Non-Goals:** publishing to a particular source control system; cloud-init settings, disk resizing, network configuration; a request/approval workflow; deleting what a failed run left behind; changing how the entity provider names or owns ingested guests.

## Decisions

- **`proxmox:clone-vm` mirrors `create-vm`.** Inputs `node` and `vmid` name the source like every other VM action; `newVmid` is the id of the clone (allocated through `/cluster/nextid`, which also turns "in use" into a clear error before anything is cloned), `name` is required. `full`, `targetNode`, `storage`, `pool`, `description` are passed only when given, so Proxmox keeps deciding the clone mode (linked for templates). The task of a clone runs on the source node, so it is followed there; the output reports the target node, where the clone ends up. Tags are not a clone parameter; a template sets them with `update-vm-config`.
- **`instance` on the three creating actions only.** They are the ones whose result is annotated. The value comes from a new `instance` getter of `ProxmoxClient` (`connectionHost` of its connection), the same value the details and inventory report.
- **Two templates, one skeleton.** A virtual machine and a container differ in every Proxmox step; the component is the same. `self-service/request-vm.yaml` chains clone → `update-vm-config` (cores, memory, tags) → optional start → `fetch:template`; `request-container.yaml` chains `create-container` → `fetch:template`. Both render `self-service/skeleton/catalog-info.yaml`.
- **Sizes are template expressions.** `${{ 2 if parameters.size == 'medium' else … }}` keeps the presets visible in the template, where adopters change them; a whole-string expression keeps the number type the actions validate.
- **Publish and register are a commented block.** The scaffolder cannot register an entity without publishing it somewhere, and which `publish:*` action applies is the adopter's. A block that is commented in the YAML documents the two steps where they belong without making the template fail in an app that has no integration. Until then the result shows the rendered annotations to paste.
- **A type of their own,** `proxmox-self-service`, and the tag `self-service`, so that they can be found apart from the per-action smoke tests.
- **Static tests, like the other templates:** known actions, accepted and required inputs, used parameters, the skeleton's annotations fed from the creating step.

## Risks / Trade-offs

- **Not run end to end here.** The dev instance must not be changed, so the chain is not executed against Proxmox; the action has unit tests against the fake, the templates are checked statically and loaded in the dev app. The expressions are plain Nunjucks.
- **A failed later step leaves the guest.** As with every multi-step template; the result of the failed run names the VMID in its log.
- **Defaults fit the dev seed** (node `pve`, source 101), not a real environment; that is what the examples are for.
