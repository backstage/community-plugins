---
'@backstage-community/plugin-announcements-backend': patch
---

Fixed announcements with an end date no longer being `current` from the start of that day. They now stay current until the end of their end date, in the server's time zone. This also applies to announcements that already exist, and to end dates set with a time through the API: the time is ignored.

The API also accepts an end date on the same day as a later start time.

On SQLite, announcements that start later the same day are no longer `current` before their start time.
