# Design

## Context

Guest details come from `/cluster/resources`, `status/current` and `config`, polled every 5 seconds on the tab. IP addresses are behind `GET /nodes/{node}/qemu/{vmid}/agent/network-get-interfaces` (QEMU guest agent; also `get-osinfo`, `get-host-name`) and `GET /nodes/{node}/lxc/{vmid}/interfaces`. Agent calls go through the guest and take from tens of milliseconds to a timeout of several seconds when the agent hangs.

## Goals / Non-Goals

**Goals:** addresses, hostname and operating system for one guest at a time, with a clear reason when unavailable.

**Non-Goals:** addresses in the inventory lists or group tables (one agent call per guest); writing through the agent (exec, file access, password); caching.

## Decisions

1. **Separate endpoints, not more fields on the details.** `GET …/guest-info` next to each details route (`/entities/…/guest-info`, `/entities/…/guests/:vmid/guest-info`, `/inventory/instances/:instance/guests/:vmid/guest-info`). The details are polled every 5 seconds and must stay fast; the frontend reads the guest information once a minute. Alternative considered: include it in the details and cache it in the backend; rejected, the backend caches nothing so far and a hanging agent would delay the status.

2. **`ProxmoxGuestInfoService`** using `ProxmoxDetailsService.connect`: one `/cluster/resources?type=vm` to locate the guest and learn its status and type. Not running → `unavailable`. Container → `lxc/{vmid}/interfaces`. Virtual machine → read `config`, check `agent` (enabled when the value starts with `1` or contains `enabled=1`), then the three agent calls in parallel, each caught on its own; the interfaces decide whether the agent answers.

3. **Response type** `ProxmoxGuestInfo`: `{ type, vmid, interfaces: Array<{ name, macAddress?, addresses: string[] }>, hostname?, os?, kernel?, unavailable?: { reason: 'stopped' | 'agent-disabled' | 'agent-unreachable' | 'not-permitted', message } }`. Addresses are `address/prefix`. `os` is the agent's `pretty-name`, or its `name` and `version`. Container interfaces are read from `inet`/`inet6` and, on newer Proxmox, from `ip-addresses`.

4. **Frontend:** `useGuestInfo(details, fetch)` asks a running guest every 60 seconds and again when its status changes; a guest that is not running is not asked, the views say so themselves. The `GuestSystem` card uses it and is passed to `GuestDetails` like the usage section, below the graphs; each address gets its own line, because a table cell cuts long text off. The entity card gets the addresses as an extra row, filtered to non-link-local (`fe80::/10`, `169.254.0.0/16`), without prefix, IPv4 first.

## Risks / Trade-offs

- [A hanging agent makes the request slow] → it is a separate request that only delays its own card.
- [Addresses reveal network layout to everyone who may read the entity] → same audience as the complete configuration, which is already shown; documented.
- [Different privilege names in Proxmox VE 8 and 9] → both named in the message and the README.
