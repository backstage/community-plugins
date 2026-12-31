# Spec Delta

## ADDED Requirements

### Requirement: Action — clone VM

`proxmox:clone-vm` SHALL clone a virtual machine or template on a named node to a new virtual machine with a given name. It SHALL accept an optional VMID for the clone, allocating the next free one otherwise, and optionally whether the clone is full, a target node, a target storage, a pool and a description. It SHALL report the node the clone is on, its VMID, its name and the VMID it was cloned from. It SHALL not be idempotent.

#### Scenario: Cloning with an allocated VMID

- **WHEN** `proxmox:clone-vm` is invoked with a node, the VMID of a template and a name
- **THEN** Proxmox is asked to clone the template to the next free VMID with that name, and the output reports that VMID, the node, the source VMID and the task identifier

#### Scenario: Cloning onto another node

- **WHEN** a target node is given
- **THEN** the clone is requested for that node, the output reports it as the node of the clone, and the task is followed on the node of the source

#### Scenario: VMID already in use

- **WHEN** `proxmox:clone-vm` is invoked with a VMID for the clone that already exists
- **THEN** the action fails with an error stating that the VMID is already in use, and nothing is cloned

#### Scenario: Only what was given is sent

- **WHEN** no storage, pool, description or clone mode is given
- **THEN** none of them is sent, and Proxmox decides the clone mode

### Requirement: Creating actions report the instance

`proxmox:create-vm`, `proxmox:create-container` and `proxmox:clone-vm` SHALL report the host and port of the Proxmox instance they acted on as `instance`, in the form the `proxmox.com/instance` annotation and the addresses of the Proxmox page take, so that a template can annotate a component with the guest it created.

#### Scenario: Created guest

- **WHEN** one of these actions succeeds against the connection for `https://pve.example.com:8006`
- **THEN** its output contains `instance: pve.example.com:8006` next to the connection title
