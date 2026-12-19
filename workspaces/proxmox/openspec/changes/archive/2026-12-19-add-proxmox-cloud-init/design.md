# Design

## Context

`proxmox:update-vm-config` posts the given fields to `/nodes/<node>/qemu/<vmid>/config`. The cloud-init options of Proxmox are ordinary keys of that endpoint (`ciuser`, `sshkeys`, `ipconfig0`, `nameserver`, `searchdomain`); `sshkeys` has to be percent-encoded by the caller in addition to the form encoding. The backend already knows how to read the interfaces of a guest for the entity views (`toInterfaces` in `ProxmoxGuestInfoService`): the guest agent for a virtual machine, `/interfaces` for a container. Write actions poll tasks with an injectable `sleep`.

## Goals / Non-Goals

**Goals:** a requested machine can be logged into without opening Proxmox; the pieces are plain actions that other templates can use.

**Non-Goals:** passwords; custom cloud-init snippets (`cicustom`); more than one network interface; attaching a cloud-init drive to a template that has none; cloud-init for containers.

## Decisions

- **Extend the existing configuration action** instead of adding a cloud-init action: cloud-init is configuration, the template sets it in the same step as the size, and Proxmox applies it in one task.
- **`sshKeys` is camel-cased and multi-line; the action encodes.** Each non-empty line must look like a public key (`ssh-…`, `ecdsa-…`, `sk-…` followed by base64); anything else fails early, which also keeps a pasted private key out of Proxmox and the logs. Encoding is `encodeURIComponent` of the lines joined by newlines.
- **`agent` as a boolean** mapped to `agent=1|0`, so that a template can make sure the option the waiting step depends on is on.
- **A separate, read-only waiting action for both guest kinds,** reusing `toInterfaces`. It retries on any error but "not permitted" and "not found", because a booting machine answers with a range of agent errors. IPv4 first, as that is what people ssh to; loopback and link-local never count.
- **Waiting is opt-in in the template** (`waitForAddress`, default off): an image without the agent would otherwise hold the run for five minutes and fail a request that did create the machine.
- **The result shows the address with a Nunjucks default,** as a skipped step has no output.

## Risks / Trade-offs

- **Silent no-op without a cloud-init drive.** Proxmox accepts the settings and nothing reads them. Documented with what the template needs.
- **A failed wait fails the run after the machine exists.** The error says so; the machine is named in the log.
