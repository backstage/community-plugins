# @backstage-community/plugin-copilot

## 1.12.0

### Minor Changes

- 7695069: Backstage version bump to v1.58.0

### Patch Changes

- Updated dependencies [7695069]
  - @backstage-community/plugin-copilot-common@1.8.0

## 1.11.0

### Minor Changes

- 4b0ee82: Backstage version bump to v1.57.1

### Patch Changes

- 96656ae: Align the metrics guidance link and stack dashboard filters on smaller screens.
- Updated dependencies [4b0ee82]
  - @backstage-community/plugin-copilot-common@1.7.0

## 1.10.0

### Minor Changes

- 964f3c3: Add opt-in multi-organization Copilot reporting through
  `copilot.ingestOrganizationTeamReports`. In enterprise dashboards, organization
  teams can be filtered by organization and team; options use the selected date
  range and remain available with partial report coverage. Organization-team
  metrics preserve the five-user privacy threshold and leave unreported days
  blank. Enterprise totals continue to fill missing days when all organizations
  are selected. Selecting a team scopes results to its owning organization,
  keeping same-slug teams distinct.
  Failed team-option and dashboard requests can be retried.
  Successful manual backfills no longer postpone the next scheduled organization
  refresh.
  Monthly active-user metrics remain unavailable when GitHub does not report
  them, and selected organizations can still be cleared when team options fail
  or become empty. Team weekly active-user charts leave unreported values blank.
  Older organization discovery results can no longer overwrite a newer refresh,
  and configured-organization dashboards can filter teams when
  `copilot.ingestOrganizationTeamReports` is enabled without `copilot.ingestTeams`.

### Patch Changes

- f745727: Added a "How do I interpret these metrics?" documentation link to the Copilot plugin header, providing users with easy access to the official GitHub Copilot usage metrics documentation.This helps users better understand the metrics displayed in the plugin, including Agent Adoption, VS Code Agent Users, and Model Usage per Chat Mode.

## 1.9.0

### Minor Changes

- f2b70cf: Enable organization-team filtering in the enterprise dashboard when
  `copilot.enterprise`, `copilot.organization`, and `copilot.ingestTeams` are
  configured. The enterprise view's Team filter is now labelled Enterprise team
  to distinguish it from organization teams.

## 1.8.0

### Minor Changes

- 55359b1: Add opt-in cost-center filtering and a separate **No cost center** dashboard scope. Incomplete GitHub membership snapshots are not applied, preventing partial rosters from skewing cost-center aggregates. Organization team data requires the GitHub App's Copilot metrics: read permission; 403/404 user-team reports are logged as errors and skipped. Backfills preserve existing totals and limit newly required user, team, and cost-center data to GitHub's rolling report window.

### Patch Changes

- d2e695b: Clear team selections when the dashboard scope changes and hide outdated options while teams load.
- Updated dependencies [55359b1]
  - @backstage-community/plugin-copilot-common@1.6.0

## 1.7.0

### Minor Changes

- af4e2f3: Updated visualisation of Agent Harness view

## 1.6.0

### Minor Changes

- 7e226cd: Backstage version bump to v1.56.2

### Patch Changes

- Updated dependencies [7e226cd]
  - @backstage-community/plugin-copilot-common@1.5.0

## 1.5.0

### Minor Changes

- e8a706e: Show named GitHub Copilot customization usage for skills, agents, MCP servers, commands, plugins, and future compatible categories.

### Patch Changes

- Updated dependencies [e8a706e]
  - @backstage-community/plugin-copilot-common@1.4.0

## 1.4.1

### Patch Changes

- e29f602: Moved `@mui/x-charts` back from v9 to v8, the newest major that still supports MUI v5. Version 9 requires `@mui/material` v7.3 or later, while this plugin and Backstage apps use MUI v5, so the dependency is now kept below v9. The charts keep the keyboard navigation and the look they had on v9.
- 76b57ea: Updated dependency `react-router` to `^7.18.0`.

## 1.4.0

### Minor Changes

- 2da17b5: Add support for the new GitHub Copilot "AI credits consumed per user" metric (`ai_credits_used`).

  The per-user metric is now ingested into `copilot_user_metrics` and aggregated to team level
  (`total_ai_credits_used` on `copilot_daily_totals`). A new **Consumption** tab is shown in the V2
  dashboard when a team is selected, displaying the total AI credits used and a chart of consumption
  over the selected timeframe. AI credits are only exposed by the user-level report, so the tab is only
  available for team-scoped views.

- 2da17b5: Added a privacy-scoped, individual ("my Copilot metrics") view showing only the signed-in user's own Copilot usage and consumption. It is mounted by default as a `/copilot/me` sub-page of the main Copilot Insights page, and can be re-attached elsewhere by overriding the `sub-page:copilot/me` extension in a frontend module.

  This view reuses the same charts and controls as the main dashboard, scoped entirely to data returned by the backend's privacy-scoped `GET /v2/me/dashboard` endpoint — it has no way to request another user's or a team's metrics.

  The plugin exports `myMetricsApiRef`, `MyMetricsApi`, `MyDashboardParams`, and
  `MyMetricsContent` for consumers that customize where this view is mounted.

### Patch Changes

- 2da17b5: Fixed the Copilot dashboard and "My Metrics" per-day charts (active users, chat requests, code completions, model/language usage, lines of code, AI credits) to always render a linear, gap-free x-axis spanning every calendar day in the selected date range. Previously, days with no Copilot activity were silently omitted from the API response and therefore skipped on the x-axis, distorting the visual spacing between data points.
- 2da17b5: Added a proper page header to the "My Copilot Metrics" personal view, showing the signed-in user's name/avatar via `HeaderMetadataUsers` alongside the page title and description. The header is now rendered by `MyMetricsContent` itself (using the signed-in user's identity) instead of a static header in `MyMetricsPage`.
- 28fab21: Limit the Remix Icon dependency to versions below 4.9.0 due to a license change.
- 319e6e1: Updated dependency `react-aria-components` to `~1.22.0`.
- Updated dependencies [2da17b5]
- Updated dependencies [2da17b5]
  - @backstage-community/plugin-copilot-common@1.3.0

## 1.3.1

### Patch Changes

- af1c9b2: Updated dependency `react-router-dom` to `^6.30.6`.
- 4e5ab20: Updated dependency `react-aria-components` to `~1.21.0`.

## 1.3.0

### Minor Changes

- 61c542e: Backstage version bump to v1.53.0
- 23dd212: Backstage version bump to v1.55.1

### Patch Changes

- c9ad758: Updated dependency `@remixicon/react` to `<4.10.0`.
  Updated dependency `react-aria-components` to `~1.20.0`.
- Updated dependencies [61c542e]
- Updated dependencies [23dd212]
  - @backstage-community/plugin-copilot-common@1.2.0

## 1.2.0

### Minor Changes

- 20bcf3c: Fix V2 dashboard 'Invalid Date' bug on PostgreSQL by normalizing date API outputs and adding defensive frontend parsing.
- 7a4ea48: Backstage version bump to v1.52.0

### Patch Changes

- 4e8bd66: Updated dependency `react-router` to `^6.30.4`.
- Updated dependencies [7a4ea48]
  - @backstage-community/plugin-copilot-common@1.1.0

## 1.1.0

### Minor Changes

- 00c9181: Fixed new frontend registration to work correctly

## 1.0.0

### Major Changes

- 95bf1ed: BREAKING CHANGE - Implemented a V2 API that uses the new Copilot Metrics API and replaces the existing implementation. Leaving the existing database tables and a legacy UI in place for existing data.

### Minor Changes

- 6cf8553: Backstage version bump to v1.51.0

### Patch Changes

- Updated dependencies [95bf1ed]
- Updated dependencies [6cf8553]
  - @backstage-community/plugin-copilot-common@1.0.0

## 0.20.0

### Minor Changes

- b5e72fb: Backstage version bump to v1.50.3

### Patch Changes

- Updated dependencies [b5e72fb]
  - @backstage-community/plugin-copilot-common@0.18.0

## 0.19.1

### Patch Changes

- bc6b0b6: Backstage version bump to v1.48.4
- Updated dependencies [bc6b0b6]
  - @backstage-community/plugin-copilot-common@0.17.1

## 0.19.0

### Minor Changes

- c8ad8f8: Backstage version bump to v1.47.2

### Patch Changes

- Updated dependencies [c8ad8f8]
  - @backstage-community/plugin-copilot-common@0.17.0

## 0.18.0

### Minor Changes

- 0990dc2: Add overall data toggle and enhance metrics visualization

## 0.17.1

### Patch Changes

- 0d18c87: Check configuration to determine whether to show enterprise or organization page.

## 0.17.0

### Minor Changes

- d2133ca: Backstage version bump to v1.46.1

### Patch Changes

- Updated dependencies [d2133ca]
  - @backstage-community/plugin-copilot-common@0.16.0

## 0.16.0

### Minor Changes

- ac31365: Backstage version bump to v1.45.3

### Patch Changes

- Updated dependencies [ac31365]
  - @backstage-community/plugin-copilot-common@0.15.0

## 0.15.1

### Patch Changes

- 6891b47: Added documentation for the New Frontend System

## 0.15.0

### Minor Changes

- 4d1cf33: Backstage version bump to v1.44.0

### Patch Changes

- Updated dependencies [4d1cf33]
  - @backstage-community/plugin-copilot-common@0.14.0

## 0.14.0

### Minor Changes

- 8c60a7f: Backstage version bump to v1.43.2

### Patch Changes

- Updated dependencies [8c60a7f]
  - @backstage-community/plugin-copilot-common@0.13.0

## 0.13.1

### Patch Changes

- 726097f: Update README.md with better installation instructions to prevent silly copy/paste errors that are exposed by the new frontend system

## 0.13.0

### Minor Changes

- 5deb1e7: Backstage version bump to v1.42.3

### Patch Changes

- Updated dependencies [5deb1e7]
  - @backstage-community/plugin-copilot-common@0.12.0

## 0.12.0

### Minor Changes

- 3f606e1: Backstage version bump to v1.41.1

### Patch Changes

- Updated dependencies [3f606e1]
  - @backstage-community/plugin-copilot-common@0.11.0

## 0.11.0

### Minor Changes

- 4b09bc8: Adds support for the new frontend system

## 0.10.0

### Minor Changes

- d3221bf: Backstage version bump to v1.40.2

### Patch Changes

- Updated dependencies [d3221bf]
  - @backstage-community/plugin-copilot-common@0.10.0

## 0.9.2

### Patch Changes

- cd78d85: - Upgraded to Backstage release 1.38
  - Applied migration to the [New JXS Transform](https://backstage.io/docs/tutorials/jsx-transform-migration/)
- Updated dependencies [cd78d85]
  - @backstage-community/plugin-copilot-common@0.9.1

## 0.9.1

### Patch Changes

- 6232241: Ensure that date is converted to the local timezone before performing comparison

## 0.9.0

### Minor Changes

- bc2b3bf: Adds engagement metrics to be viewed. No personal details are currently stored.
  (Like information on who hasnt been using its license).

  This is done by fetching the seat billing information from Github.
  [API ref](https://docs.github.com/en/rest/copilot/copilot-user-management?apiVersion=2022-11-28#list-all-copilot-seat-assignments-for-an-organization)

  It then selects out the following metrics based of the billing information

  - Total assigned seats
  - Seats never used
    (user has undefined last_activity_at property)
  - Seats not used in the last 7/14/28 days
    (diff between "today" and last_activity_at)

  This is presented in a slightly different way since they are absolute numbers.
  The following metrics are presented based on the last day of the selected period range

  - Total assigned seats
  - Seats never used
  - Inactive seats last 7/14/28 days

  The following metrics are calculated as average for the selected period range
  excluding weekends (since usage usually goes down during theese days).

  - Avg Total Active users
  - Avg Total Engaged users
  - Avg IDE Completion users
  - Avg IDE Chat users
  - Avg Github.com Chat users
  - Avg Github.com PR users

  All of the new metrics also have an own bar chart displaying this over the selected period range.
  (Except seats not used in 7/14/28 days, who got a line-chart with multiple lines)

  The backend has also been updated to use Octokit to fetch data instead of own implementation.
  This also fixes the problem with pagination for some endpoints.

### Patch Changes

- 522b3f9: Allows url for copilot to be relative instead of absolute.
- Updated dependencies [bc2b3bf]
  - @backstage-community/plugin-copilot-common@0.9.0

## 0.8.0

### Minor Changes

- ec1324b: Backstage version bump to v1.37.0

### Patch Changes

- Updated dependencies [ec1324b]
  - @backstage-community/plugin-copilot-common@0.8.0

## 0.7.0

### Minor Changes

- 2bae2d2: Backstage version bump to v1.36.1

### Patch Changes

- Updated dependencies [2bae2d2]
  - @backstage-community/plugin-copilot-common@0.7.0

## 0.6.1

### Patch Changes

- 10cacf8: Updated a table header to match what it actually displays in the table
- Updated dependencies [10cacf8]
  - @backstage-community/plugin-copilot-common@0.6.0

## 0.6.0

### Minor Changes

- f5be5aa: Backstage version bump to v1.35.1

### Patch Changes

- Updated dependencies [f5be5aa]
  - @backstage-community/plugin-copilot-common@0.5.0

## 0.5.0

### Minor Changes

- dab14da: Fix incorrectly reporting acceptance rate

## 0.4.3

### Patch Changes

- 46c4837: Fix division by zero in language stats

## 0.4.2

### Patch Changes

- 8007ea2: Removes Portuguese from the README

## 0.4.1

### Patch Changes

- 6bf6fe4: Updated READMEs to clarify installation instructions including locations to run commands from and steps for new backend system

## 0.4.0

### Minor Changes

- 53e7191: Backstage version bump to v1.34.2

### Patch Changes

- Updated dependencies [53e7191]
  - @backstage-community/plugin-copilot-common@0.4.0

## 0.3.0

### Minor Changes

- 7f17c9f: Introduced support for organizations and team metrics visualization in the Copilot plugin.

### Patch Changes

- Updated dependencies [7f17c9f]
  - @backstage-community/plugin-copilot-common@0.3.0

## 0.2.3

### Patch Changes

- 399dc3b: Backstage version bump to v1.32.2
- Updated dependencies [399dc3b]
  - @backstage-community/plugin-copilot-common@0.2.2

## 0.2.2

### Patch Changes

- 3dea8f4: - Acceptance Rate Average card now show acceptance/suggestion rate instead of lines/days

  - Languages breakdown table had the wrong title for column "Total suggestions"

## 0.2.1

### Patch Changes

- 0617e87: Backstage version bump to v1.31.1
- Updated dependencies [0617e87]
  - @backstage-community/plugin-copilot-common@0.2.1

## 0.2.0

### Minor Changes

- c55888b: Remove "private" field from package.json to allow potential publishing

### Patch Changes

- Updated dependencies [c55888b]
  - @backstage-community/plugin-copilot-common@0.2.0

## 0.1.1

### Patch Changes

- ad6f23d: Backstage version bump to v1.30.2
- Updated dependencies [ad6f23d]
  - @backstage-community/plugin-copilot-common@0.1.1

## 0.1.0

### Minor Changes

- 2d5f011: Introduced the GitHub Copilot plugin, checkout the plugin's [`README.md`](https://github.com/backstage/community-plugins/tree/main/workspaces/copilot/plugins/copilot) for more details!

### Patch Changes

- Updated dependencies [2d5f011]
  - @backstage-community/plugin-copilot-common@0.1.0
