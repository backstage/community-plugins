# Spec Delta

## MODIFIED Requirements

### Requirement: A dedicated permission guards the inventory

The system SHALL define a resource permission named `proxmox.inventory.read` of the resource type `proxmox-resource`, SHALL make it known to the permission framework, and SHALL obtain the decision for the calling user on every request to the inventory API before contacting Proxmox. A denial SHALL reject the request; a conditional decision SHALL limit it to the resources that match. The API SHALL accept user credentials only.

#### Scenario: Allowed user

- **WHEN** a user for whom the permission is allowed requests the inventory
- **THEN** the inventory is returned

#### Scenario: Denied user

- **WHEN** a user for whom the permission is denied requests the inventory or the details of a resource
- **THEN** the request is rejected as not allowed and no request is made to Proxmox

#### Scenario: Unauthenticated request

- **WHEN** a request carries no user credentials
- **THEN** it is rejected and no request is made to Proxmox

#### Scenario: No permission policy installed

- **WHEN** the Backstage instance has no permission policy
- **THEN** the permission is allowed, as for every Backstage permission

#### Scenario: Entity details are not affected

- **WHEN** a user for whom the permission is denied requests the entity details of an entity they may read
- **THEN** the entity details are returned as before

#### Scenario: Conditional decision

- **WHEN** the decision for a user is conditional
- **THEN** the inventory and its single resources are limited to what matches the conditions, and the entity details of entities the user may read are returned as before
