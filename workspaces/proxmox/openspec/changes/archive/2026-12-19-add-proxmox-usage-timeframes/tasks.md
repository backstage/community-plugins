# Tasks

## 1. Backend and common

- [x] 1.1 Add `ProxmoxUsageTimeframe` to `plugin-proxmox-common` and widen `ProxmoxUsageHistory.timeframe`
- [x] 1.2 Read the history for a timeframe in `ProxmoxUsageHistoryService`, with tests
- [x] 1.3 Accept `timeframe` on the five usage routes, with router tests
- [x] 1.4 Update the backend and common READMEs and API reports and add changesets

## 2. Frontend

- [x] 2.1 Pass the timeframe through the API client, with tests
- [x] 2.2 Add the selector to the usage section, show histories of longer timeframes without live points, with tests
- [x] 2.3 Format the time axis and the tooltip by timeframe and name the timeframe when nothing was recorded, with tests
- [x] 2.4 Update the frontend README and API report and add a changeset

## 3. Verification

- [x] 3.1 Run `yarn tsc:full`, `yarn lint:all`, the tests of the changed packages and regenerate the knip reports
- [x] 3.2 Check the selector in a browser against the dev instance
