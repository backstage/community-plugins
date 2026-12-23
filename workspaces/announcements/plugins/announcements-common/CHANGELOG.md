# @backstage-community/plugin-announcements-common

## 0.28.0

### Minor Changes

- bdde82b: Backstage version bump to v1.58.0

## 0.27.0

### Minor Changes

- bc254a1: Backstage version bump to v1.57.1

## 0.26.0

### Minor Changes

- 7f450a0: Backstage version bump to v1.56.2

## 0.25.0

### Minor Changes

- 215ed63: Backstage version bump to v1.55.1

## 0.24.0

### Minor Changes

- bae4489: Backstage version bump to v1.54.5

## 0.23.0

### Minor Changes

- 28ac778: Backstage version bump to v1.53.0

## 0.22.0

### Minor Changes

- fa4b770: Backstage version bump to v1.52.0

## 0.21.0

### Minor Changes

- ea738a2: Backstage version bump to v1.51.0

## 0.20.0

### Minor Changes

- 510c863: Backstage version bump to v1.50.2

## 0.19.0

### Minor Changes

- e0c2eb4: Backstage version bump to v1.49.2

## 0.18.0

### Minor Changes

- 8b42b6b: Backstage version bump to v1.48.2

## 0.17.0

### Minor Changes

- 99b4b52: Backstage version bump to v1.47.2

## 0.16.0

### Minor Changes

- c299df2: Backstage version bump to v1.47.1

## 0.15.0

### Minor Changes

- b9c2943: Backstage version bump to v1.46.1

## 0.14.0

### Minor Changes

- 411e4c6: Backstage version bump to v1.46.0.
  This release includes fix for frontend error `Package subpath './' is not defined by "exports"`.

## 0.13.0

### Minor Changes

- bda0481: Backstage version bump to v1.45.1

## 0.12.1

### Patch Changes

- 95470f7: Add auditing of announcement creation, updates, and deletions via [Auditor Service](https://backstage.io/docs/backend-system/core-services/auditor/).

## 0.12.0

### Minor Changes

- cd040b2: Backstage version bump to v1.44.0

## 0.11.0

### Minor Changes

- d34e875: Added updated_at field, extended sorting capabilities NewAnnouncementsBanner

## 0.10.0

### Minor Changes

- 2d1724c: Backstage version bump to v1.43.2

## 0.9.1

### Patch Changes

- 2007a96: Fixed #5322 that caused `500` errors when fetching existing announcements with null `until_date`.

## 0.9.0

### Minor Changes

- 4a3e603: Added support for an `until_date` field in announcements and introduced a new `current` filter.
- 4a89fd8: With these changes, notifications can be enabled whenever new announcement is created. Announcement notifications are disabled by-default. For details, about notification, please refer [`Notifications`](https://backstage.io/docs/notifications/) docs.

  announcements: integration with notifications #4378

## 0.8.0

### Minor Changes

- e121abb: Backstage version bump to v1.42.3

## 0.7.0

### Minor Changes

- 220cc20: Backstage version bump to v1.41.1

## 0.6.0

### Minor Changes

- 775d236: Backstage version bump to v1.40.2

## 0.5.1

### Patch Changes

- 8c803d8: Added support for tags in announcements

## 0.5.0

### Minor Changes

- 7e38fa0: Backstage version bump to v1.39.1

## 0.4.0

### Minor Changes

- 9c94358: Added support for submitting announcements on behalf of a team the user is a member of.
  This field is optional. if not specified, the announcement will be submitted using the current publisher user.

## 0.3.2

### Patch Changes

- 11be6bb: chore(deps): Upgrade to Backstage 1.38

## 0.3.1

### Patch Changes

- 1f34951: Upgraded to Backstage release 1.37.

## 0.3.0

### Minor Changes

- 22d99d3: - Added a `start at` field to allow users to set the date when an announcement occurred.
  - Announcements can now be sorted by `createdAt` (default) or `startAt` date, with customizable order (`desc` or `asc`).
  - Updated the New Announcement form to accommodate `start at` and future fields.
  - Added `Created at` and `Start at` columns to the admin view table.

## 0.2.0

### Minor Changes

- e06ffa0: Backstage version bump to v1.35.1

## 0.1.3

### Patch Changes

- e282a2d: Minor improvements to README documentation

## 0.1.2

### Patch Changes

- 126b459: Minor bump to fix release process - this should kick off the first release of the announcements plugins under the @backstage-community scope.

## 0.1.1

### Patch Changes

- 48094fc: Bump all dependencies to be in line with Backstage v1.34.2. This is the first versioned release of the announcement plugins under the `@backstage-community` scope.
