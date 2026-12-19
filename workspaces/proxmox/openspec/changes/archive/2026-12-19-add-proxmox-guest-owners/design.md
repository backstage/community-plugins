# Design

## Context

`proxmoxEntities` in the catalog module is a pure function of the connection, the `/cluster/resources` list and the options; every entity gets `options.owner`. The resource list has the tags and the pool of a guest, not its description; that is part of the guest configuration (`/nodes/<node>/<type>/<vmid>/config`). The entities must not depend on volatile state, so that an unchanged inventory yields identical entities.

## Goals / Non-Goals

**Goals:** guests get the owner Proxmox already knows; no behaviour change without configuration; the cheap sources stay free.

**Non-Goals:** owners for nodes and instances; checking that the owner exists; writing owners back to Proxmox; a custom mapping function (a catalog processor can still rewrite owners).

## Decisions

- **Order: tag, description, pool, configured owner.** From the most specific and deliberate statement about one guest to the most general. A pool is often a place, not an owner, so it comes last.
- **A tag can only carry a name.** Proxmox tags cannot contain `:` or `/`, so `owner-team-a` means `group:default/team-a`. Users as owners are possible through the description or the pool mapping.
- **Description is opt-in and read by the provider, not the mapper.** The provider reads the configurations (six at a time) for the selected guests that have no owner tag and passes a map of descriptions to `proxmoxEntities`, which stays pure. A failed read is logged at debug level and skipped.
- **Pattern:** `owned by <ref>` or `owner[:=] <ref>`, case-insensitive, first match; trailing punctuation is dropped. The reference is parsed with the catalog model's `parseEntityRef` (defaults `group`, `default`) and written in full.
- **Configuration under `ownership`,** next to the existing `owner`, which keeps its meaning as the fallback.
- **Selection first:** the guests to read are those `vms`/`containers` select, so the tag filter also limits the cost.

## Risks / Trade-offs

- **One request per guest and refresh with `description`.** At the default 30 minutes and six at a time this is modest; the README says so, and the tag is the free alternative.
- **Anyone who may edit a guest's notes or tags can set its owner.** That is the point, but it means ownership follows Proxmox permissions; documented.
