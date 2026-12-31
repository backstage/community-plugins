## MODIFIED Requirements

### Requirement: Usage history is read by entity reference

The backend SHALL offer a read operation that takes a catalog entity reference and returns the usage history of the Proxmox object the entity's `proxmox.com/` annotations refer to, resolved with the same rules as the entity details. Access SHALL be that of the entity details with `proxmox.usage.read` on top, for authenticated users and entities the caller may read. This operation SHALL NOT require the inventory permission.

#### Scenario: Entity of a virtual machine

- **WHEN** a user requests the usage history of an entity annotated with `proxmox.com/vmid: "100"` that they may read
- **THEN** the response contains the history of the virtual machine with the id 100

#### Scenario: Entity the caller may not read

- **WHEN** a user requests the usage history of an entity the catalog does not return to them
- **THEN** the request is rejected as not found and no request is sent to Proxmox

#### Scenario: Unauthenticated caller

- **WHEN** a request arrives without user credentials
- **THEN** it is rejected before the catalog or Proxmox is asked

#### Scenario: Without the usage permission

- **WHEN** a user with `proxmox.entity.read` and without `proxmox.usage.read` requests the usage history of an entity
- **THEN** the request fails with a not-allowed error that names `proxmox.usage.read`, and no request is sent to Proxmox
