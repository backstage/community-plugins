# Design

## Context

`actions/vms.ts` and `actions/containers.ts` register the guest actions; `actions/lifecycle.ts` holds what both kinds share (`deleteInstance` reads `status/current`, which carries the name, before it stops and deletes). Proxmox changes a container with `PUT /nodes/{node}/lxc/{vmid}/config`, synchronously, where a VM takes `POST …/qemu/{vmid}/config` and answers with a task. `examples/proxmox-templates/self-service` holds the two request templates; `templates.test.ts` checks that their steps use registered actions with inputs they accept.

## Decisions

- **A container action of its own**, not a `type` input on the VM action: every action targets one kind of resource (the registry test enforces it), and the fields differ (`hostname` and `swap` against `name`, `sockets` and cloud-init).
- **No task fields on `update-container-config`:** the request is synchronous; there is nothing to wait for.
- **`expectedName` on the delete actions**, checked against the status that is read anyway, before anything is stopped. A scaffolder form cannot compare two fields or look a guest up; the action can. VMIDs are reused in Proxmox, so "delete 104" from an old bookmark is exactly the mistake to catch.
- **Retire purges** (`purge: true`) and stops a running guest (`stopIfRunning: true`): retiring means it is gone, and a leftover backup job for a missing guest is a report finding.
- **Confirmation as a required checkbox that only accepts `true`**, and the delete step runs `if` it is set, so a request through the API without it does nothing.
- **Sizes repeat the numbers of the request templates** as expressions in the steps; they are there to be changed.
- **Guest by node and VMID.** The fields can be prefilled through the address of the template form (`?formData=`), which the README shows; picking from the catalog would tie the templates to how an adopter ingests guests.
- **Catalog entities are not touched.** An ingested guest disappears from the catalog with the next run of the entity provider; a hand-written component stays, and the report "points at nothing" names it.

## Risks / Trade-offs

- **A resized running VM** takes new cores and memory at its next restart unless hotplug is enabled; the template says so. Containers change at once.
- **Shrinking memory below what the guest uses** is the user's call; Proxmox accepts it.
- **Not run against the dev instance:** its guests must not be changed. Covered by unit tests with a fake Proxmox and by the template checks.
