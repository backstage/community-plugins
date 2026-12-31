# Design

## Context

`overview/InventoryOverview.tsx` renders the summary cards and the node cards from the inventory that `InventoryLists.tsx` loads and polls. Reports, maintenance and capacity each have a hook built on `useReadOnRequest` (`useProxmoxReport`, `useProxmoxMaintenance`, `useProxmoxCapacity`) that reads on mount and on `refresh()`, and keeps the last value when a later read fails. The refresh button of the page calls the inventory's `refresh`.

## Decisions

- **Reuse the three endpoints** instead of a new "attention" endpoint: the numbers are then exactly those of the tabs they link to, and permissions are applied where they already are.
- **Read once, not polled.** The report asks every backup storage and the capacity a month of history per storage; neither changes by the minute. The cards read on mount; the page's refresh control also refreshes them. `InventoryOverview` exposes that through a `refreshToken` prop that `InventoryLists` increments on refresh — the hooks are called inside the overview so that the three requests are only made when the overview is shown.
- **Pure counting functions** in `overview/attention.ts`, tested without rendering:
  - `countFindings(report)` → total and kinds sorted by count;
  - `countMaintenance(maintenance)` → nodes with `newerKernel`, nodes with `pendingUpdates > 0`;
  - `countFullStorages(capacity, now)` → storages with `used / total ≥ 0.9` (the danger level of the usage bars) or `fullAt` within 30 days.
- **Thresholds are constants** (90 %, 30 days). Configurable thresholds are a separate idea and not part of this change.
- **Card states:** loading → skeleton; error without a value → "could not be read" with the message; zero → "Nothing to do" in normal colour; otherwise the count in warning colour with a line of detail. Each card is a `group` named by its title; the title links to the tab.
- **Kinds are labelled as on the reports tab**; the labels are exported from `reports/InventoryReports.tsx` rather than duplicated.

## Risks / Trade-offs

- **Three more requests when the page is opened**, since the overview is the landing view. They run in parallel with the page already usable; nothing waits for them.
- **A count is not a judgement:** seven findings may all be accepted. The card links to the rows; dismissing findings is out of scope.
