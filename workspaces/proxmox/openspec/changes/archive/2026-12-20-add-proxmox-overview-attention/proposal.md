# Proposal

## Why

The overview says what is up and how full it is. What needs a person — findings of the report, nodes that wait for a reboot or have updates pending, storages that run full — is on three other tabs. Someone who opens the page in the morning has to visit each to learn that there is nothing to do.

## What Changes

- The overview gets a row **"Needs attention"** between the summary and the nodes, with three cards:
  - **Report findings**: how many, and the two most frequent kinds; links to Reports.
  - **Nodes to maintain**: how many wait for a reboot and how many have updates pending; links to Maintenance.
  - **Storages running full**: how many are at 90 % or more, or will be full within 30 days at their rate of growth; links to Capacity.
- Each card reads what its tab reads, once when the overview is shown and again with the refresh control — not every 30 seconds. A card that cannot be read says so and does not affect the others. A card with nothing to do says so plainly.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/inventory-page`: the "Needs attention" row of the overview.

## Impact

- `@backstage-community/plugin-proxmox` (minor). No backend change: the cards use `GET /reports`, `/maintenance` and `/capacity`.
- Opening the overview now also issues these three requests, which read more from Proxmox than the inventory does (the capacity reads a month of history per storage).
