# Spec Delta

## ADDED Requirements

### Requirement: Self-service templates resize a guest

The repository SHALL ship the self-service templates "Resize a virtual machine" and "Resize a container", of the type `proxmox-self-service`. Each SHALL ask for the guest and a size — small, medium or large — and SHALL apply the cores and memory of that size with `proxmox:update-vm-config` or `proxmox:update-container-config`. The result SHALL link to the guest on the Proxmox page and report its configuration after the change.

#### Scenario: A larger container

- **WHEN** "Resize a container" is run for a container with the size "large"
- **THEN** the container is given 4 cores and 4096 MiB of memory

#### Scenario: A smaller virtual machine

- **WHEN** "Resize a virtual machine" is run with the size "small"
- **THEN** the virtual machine is given 1 core and 1024 MiB of memory

### Requirement: Self-service templates retire a guest

The repository SHALL ship the self-service templates "Retire a virtual machine" and "Retire a container", of the type `proxmox-self-service`. Each SHALL ask for the guest (node and VMID, and optionally the connection), for its name, and for a confirmation that cannot be left unchecked, and SHALL delete the guest with `proxmox:delete-vm` or `proxmox:delete-container`: tied to the name, stopping a running guest first, and removing it from backup jobs and HA configuration.

#### Scenario: Retiring a running container

- **WHEN** "Retire a container" is run for a running container with its name and the confirmation
- **THEN** the container is stopped and deleted

#### Scenario: Wrong VMID

- **WHEN** "Retire a virtual machine" is run with a VMID that belongs to a guest with another name
- **THEN** the run fails and nothing is deleted

#### Scenario: Not confirmed

- **WHEN** a retire template is submitted without the confirmation
- **THEN** the form does not accept it
