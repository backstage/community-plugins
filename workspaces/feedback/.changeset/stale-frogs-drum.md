---
'@backstage-community/plugin-feedback': minor
---

Add new frontend system support for the Feedback page, catalog tab, and floating feedback button through the `@backstage-community/plugin-feedback/alpha` entry point.

Move the Feedback pages, table, and dialogs to Backstage UI. Ensure the app loads `@backstage/ui/css/styles.css`. In the new frontend system, Feedback notifications appear as toasts that dismiss after five seconds.

Update Backstage dependencies to the versions shipped with Backstage 1.57.4. Upgrade the Feedback frontend and backend together for linked Jira ticket details.
