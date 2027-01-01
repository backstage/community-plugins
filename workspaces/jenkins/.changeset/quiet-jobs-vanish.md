---
'@backstage-community/plugin-jenkins': patch
'@backstage-community/plugin-jenkins-backend': patch
'@backstage-community/plugin-jenkins-common': patch
---

A job or build that doesn't exist in Jenkins is now reported as a 404 instead of a 500, so a missing project is no longer shown as a connection problem.
