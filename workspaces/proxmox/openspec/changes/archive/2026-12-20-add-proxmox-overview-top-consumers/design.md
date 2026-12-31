# Design

## Context

The inventory lists every guest with `status`, `template`, `cpu` (a fraction of its CPUs), `cpus` and `memory` (`used`, `total`), refreshed every 30 seconds. `overview/summary.ts` holds the pure functions of the overview; `CpuUsage` and `AmountUsage` draw usage.

## Decisions

- **Absolute use, not percentage.** The question is who loads the node. `cpu × cpus` and `memory.used` answer that; the row still shows the percentage in its bar.
- **`topConsumers(guests, by, limit)`** in `summary.ts`: running, not a template, usage reported and above zero; ties by instance and id, so the order does not jump between refreshes.
- **Five rows, fixed.** Enough to name the culprit; the guests list has the rest and is linked from the heading.
- **Placement:** after the instances, before the nodes.
- **A moment, not an average:** the figures are those of the last inventory read. Averages would need the history endpoint per guest, which is out of scope.

## Risks / Trade-offs

- With few guests the lists show nearly everything; harmless.
