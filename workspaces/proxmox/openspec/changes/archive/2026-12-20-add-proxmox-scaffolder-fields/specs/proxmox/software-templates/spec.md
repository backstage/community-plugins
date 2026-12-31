# Spec Delta

## MODIFIED Requirements

### Requirement: Self-service templates retire a guest

The repository SHALL ship the self-service templates "Retire a virtual machine" and "Retire a container", of the type `proxmox-self-service`. Each SHALL let the user pick the guest, taking its connection, node, VMID and name from the pick, and SHALL ask for a confirmation that cannot be left unchecked. It SHALL delete the guest with `proxmox:delete-vm` or `proxmox:delete-container`: tied to the name, stopping a running guest first, and removing it from backup jobs and HA configuration.

#### Scenario: Retiring a running container

- **WHEN** "Retire a container" is run for a running container with its name and the confirmation
- **THEN** the container is stopped and deleted

#### Scenario: Wrong VMID

- **WHEN** "Retire a virtual machine" is run with a VMID that belongs to a guest with another name
- **THEN** the run fails and nothing is deleted

#### Scenario: Not confirmed

- **WHEN** a retire template is submitted without the confirmation
- **THEN** the form does not accept it

## ADDED Requirements

### Requirement: Self-service templates pick from Proxmox

The six self-service templates SHALL use the Proxmox form fields where they name something that exists: the request templates for the connection, the node and the pool, the virtual machine request for the template to clone, and the container request for the OS template and the storage; the resize and retire templates for the guest. The per-action templates SHALL keep plain inputs.

#### Scenario: Requesting a virtual machine

- **WHEN** a user opens "Request a virtual machine"
- **THEN** the connection, the node and the template to clone are picked from what Proxmox has, the node and the template narrowed to the chosen connection

#### Scenario: Requesting a container

- **WHEN** a user opens "Request a container"
- **THEN** the OS template and the storage are picked from what the chosen node has, the storage from those that hold container volumes

#### Scenario: Resizing

- **WHEN** a user opens "Resize a container"
- **THEN** the container is picked from the containers of all connections, and its connection, node and VMID are what the action is given

#### Scenario: Per-action templates

- **WHEN** a per-action template is opened
- **THEN** its inputs are the inputs of the action, as text and numbers
