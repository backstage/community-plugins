# Proposal

## Why

When a node is busy or short of memory, the next question is "who is it?". The guests list can be sorted by CPU or memory, but that is a tab, a sort and a mental filter away from the overview that raised the question.

## What Changes

- The overview gets a section **"Top consumers"** with two short lists: the five running guests that use the most CPU, and the five that use the most memory, right now. Each row names the guest (linking to its page), its node, and its usage as a bar with figures.
- CPU is ranked by cores in use (usage × CPUs), memory by bytes in use, so that a small guest at 100 % does not outrank a large one that uses more.
- The section is left out when no running guest reports usage.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/inventory-page`: the top consumers of the overview.

## Impact

- `@backstage-community/plugin-proxmox` (minor). Computed from the inventory the page already loads: no new request, and it refreshes with the lists.
