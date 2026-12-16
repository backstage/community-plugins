---
'@backstage-community/plugin-feedback-backend': major
---

The Jira ticket endpoint now looks up the issue linked to the stored feedback record. This limits lookups to tickets associated with feedback and returns the ticket status, assignee display name, and a single avatar URL.

When calling `GET /:feedbackId/ticket` directly, pass the ID of an existing feedback record with a linked Jira ticket and omit the `ticketId` and `projectId` query parameters. Read `data.avatarUrl` in place of `data.avatarUrls`. The avatar URL and assignee name can be null. Upgrade the Feedback frontend and backend together.

Update Backstage dependencies to the versions shipped with Backstage 1.57.4.
