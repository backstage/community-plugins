# Spec Delta

## MODIFIED Requirements

### Requirement: The page requires the inventory permission

The page SHALL show that the user is not allowed to view the Proxmox inventory, instead of an error, when the backend rejects a request of the page as not allowed, SHALL NOT show inventory data then, and SHALL NOT repeat the request on its own. A user whose permission is limited to some resources SHALL see the lists with those resources and a note that only a part is listed, and the message on the pages of resources outside them.

#### Scenario: User without the permission

- **WHEN** a user for whom the permission is denied opens the page or one of its detail pages
- **THEN** a message says they are not allowed to view the Proxmox inventory, and no inventory data is shown

#### Scenario: User with the permission

- **WHEN** a user for whom the permission is allowed opens the page
- **THEN** the lists are shown

#### Scenario: Limited permission

- **WHEN** a user who may view only the guests of one pool opens the page, and then the page of a node
- **THEN** the lists show those guests and a note that only a part of the inventory is listed, not that no instance is configured, and the node page says that they are not allowed to view it
