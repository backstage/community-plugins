## MODIFIED Requirements

### Requirement: Access follows catalog access

The system SHALL require the `proxmox.entity.read` permission of the caller, SHALL load the entity from the catalog with the credentials of the caller and SHALL return details only when the catalog returns the entity. Under a conditional decision the Proxmox resource the entity refers to SHALL match. Requests without user credentials SHALL be rejected.

#### Scenario: User may not read the entity

- **WHEN** a user requests details of an entity the catalog does not return to that user
- **THEN** the request fails with a not-found error and no request is sent to Proxmox

#### Scenario: Unauthenticated request

- **WHEN** the endpoint is called without credentials
- **THEN** the request is rejected as unauthenticated

#### Scenario: Without the permission

- **WHEN** a user without `proxmox.entity.read` requests details of an entity they may read in the catalog
- **THEN** the request fails with a not-allowed error that names the permission, and no request is sent to Proxmox

#### Scenario: Without the inventory permission

- **WHEN** a user with `proxmox.entity.read` and without `proxmox.inventory.read` requests details of an entity
- **THEN** the details are returned
