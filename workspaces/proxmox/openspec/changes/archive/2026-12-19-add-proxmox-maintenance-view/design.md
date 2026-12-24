# Design

## Context

The health view already counts pending updates per node (`/nodes/<node>/apt/update`). `/nodes/<node>/status` reports `pveversion`, `uptime` and the running kernel (`current-kernel.release`, or the second word of `kversion`). `/nodes/<node>/apt/versions` lists the Proxmox packages with their state, among them the installed kernels (`proxmox-kernel-<release>-pve[-signed]`, formerly `pve-kernel-<release>-pve`). Proxmox has no "reboot required" flag. Migration is `POST /nodes/<node>/qemu/<vmid>/migrate` (`target`, `online`, `with-local-disks`) and `POST /nodes/<node>/lxc/<vmid>/migrate` (`target`, `restart`); both answer with a task.

## Goals / Non-Goals

**Goals:** see what needs patching and rebooting across all nodes; empty a node from a template or an agent.

**Non-Goals:** installing updates or rebooting a node; maintenance mode of the HA manager; moving the guests back; a button on the page (the actions are reached through templates and MCP, like every other change this plugin makes); the list of packages.

## Decisions

- **Reboot pending is derived:** the newest installed kernel package, compared with the running release by its numbers. It is reported as `newerKernel`, a fact, and the page words it as "reboot pending". When no kernel package is listed (a containerised node, a token without the privilege) nothing is claimed.
- **Three reads per node, six nodes at a time,** each on its own: a refused read leaves out its figures. Refusals are folded into one warning per kind, as every node refuses alike.
- **Guests are counted from the inventory,** over all guests of the node, like the capacity view.
- **Separate actions for VM and container,** as everywhere in this plugin: the options differ (`online` and local disks against `restart`).
- **Sensible defaults from the current status:** a running VM migrates online, a running container by restart. Passing the flag overrides.
- **Drain is sequential.** Parallel migrations compete for the migration network, and Proxmox itself defaults to one worker. Each guest has its own timeout (default 30 minutes).
- **Target choice** by free memory (`maxmem − mem` of the node, minus the memory of the guests already sent there). It is a placement hint, not a scheduler: no CPU, storage or HA group awareness. A guest Proxmox refuses to place fails on its own.
- **A failed migration does not stop the drain;** the action fails at the end and names what stayed, so that a rerun picks up exactly those.
- **All three are destructive** in the registry: they move workloads and restart containers; dry runs skip them.

## Risks / Trade-offs

- **Not verified against a real cluster:** the dev instance has one node and guests that cannot run. Covered by unit tests and a scripted stand-in.
- **Local disks and passed-through devices** make migrations fail; `withLocalDisks` covers the first, the error of Proxmox says the rest.
