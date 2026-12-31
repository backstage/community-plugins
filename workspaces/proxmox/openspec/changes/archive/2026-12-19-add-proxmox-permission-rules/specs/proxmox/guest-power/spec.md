# Spec Delta

## MODIFIED Requirements

### Requirement: A dedicated permission guards power changes

The system SHALL define a resource permission named `proxmox.guest.power` of the resource type `proxmox-resource`, export it from the common package and register it with the permission framework. Every power request SHALL be decided with the credentials of the caller and SHALL be rejected with a not-allowed error unless the decision is an allow, or is conditional and the guest matches its conditions. The permission SHALL NOT be needed to read anything.

#### Scenario: User without the permission

- **WHEN** a user who is denied `proxmox.guest.power` requests to stop a guest
- **THEN** the request fails with a not-allowed error that names the permission, and nothing is sent to Proxmox

#### Scenario: Reading is unaffected

- **WHEN** a user who is denied `proxmox.guest.power` opens the details of an entity
- **THEN** the details are returned as before

#### Scenario: Guest outside the conditions

- **WHEN** a user whose decision is conditional requests to stop a guest that does not match the conditions
- **THEN** the request fails with a not-allowed error that names the permission, and nothing is sent to Proxmox

### Requirement: The views offer a power menu

The entity card, the "Proxmox" tab of a single guest, the view of an opened member of a guest group and the guest page of the Proxmox page SHALL offer a "Power" menu with the entries Start, Shut down, Reboot and Stop to users who have the power permission for the guest shown, and SHALL NOT show it to others or for templates. Start SHALL be available only while the guest is stopped, and the other entries only while it is not stopped.

#### Scenario: Stopped guest

- **WHEN** an allowed user opens the menu of a stopped virtual machine
- **THEN** Start can be chosen and Shut down, Reboot and Stop cannot

#### Scenario: Running guest

- **WHEN** an allowed user opens the menu of a running container
- **THEN** Shut down, Reboot and Stop can be chosen and Start cannot

#### Scenario: No permission

- **WHEN** a user without the power permission opens the card or the tab
- **THEN** there is no power menu and everything else is shown as before

#### Scenario: Template

- **WHEN** the views show a template
- **THEN** there is no power menu

#### Scenario: Permission for some guests

- **WHEN** a user who has the power permission only for the guests of one pool opens a guest of that pool and then a guest outside it
- **THEN** the first view has a power menu and the second has none
