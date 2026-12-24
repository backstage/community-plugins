## 1. Permissions

- [x] 1.1 Add the nine read permissions and `ProxmoxAccess` to the common package
- [x] 1.2 Ask every route for the permission of how it reaches the resource and of what it reads, in one question, and apply conditional decisions each by itself
- [x] 1.3 Guard the reading actions, and the report, health, capacity and maintenance actions with their own permission on top
- [x] 1.4 Serve `GET /access`

## 2. Views

- [x] 2.1 Read what the user may do once per page, and skip reads that would be refused
- [x] 2.2 Leave out cards, tabs and attention cards the user may not read; show the live readings without the history; name the missing permission where a whole view is denied

## 3. Finish

- [x] 3.1 Tests for every permission of every route and action, conditional entity access, the access summary and the views
- [x] 3.2 List every permission and what it guards in the backend README; update the other READMEs, API reports and changesets
