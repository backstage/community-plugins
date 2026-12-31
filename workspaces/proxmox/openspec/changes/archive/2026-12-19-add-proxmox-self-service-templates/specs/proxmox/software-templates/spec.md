# Spec Delta

## ADDED Requirements

### Requirement: Self-service templates request a guest for a component

The system SHALL ship a template that requests a virtual machine by cloning a template, and one that requests a container, in a folder of their own; they SHALL NOT count as per-action templates, and SHALL be typed apart from them. Each SHALL ask for the name and owner of the component the guest is for and for a size, SHALL only use registered Proxmox actions and built-in scaffolder actions, and SHALL be registered in the app configuration.

#### Scenario: Requesting a virtual machine

- **WHEN** a user runs the virtual machine template with a component name, an owner and the size "medium"
- **THEN** the template clones the template machine under that name, gives it the cores and memory of that size, and starts it only if the user asked for that

#### Scenario: Requesting a container

- **WHEN** a user runs the container template with a component name, an owner and a size
- **THEN** the template creates a container with that hostname and the cores, memory and root filesystem of that size

#### Scenario: Only known actions and inputs

- **WHEN** the self-service templates are checked against the registered actions
- **THEN** every Proxmox step names a registered action, passes only inputs that action accepts and all inputs it requires, and every parameter the template collects is used

### Requirement: Self-service templates annotate the component

Each self-service template SHALL render a `catalog-info.yaml` for the component from a skeleton, with the `proxmox.com/instance` and `proxmox.com/vmid` annotations set from what the creating step reported, and the name, description and owner the user gave. Its result SHALL link to the new guest on the Proxmox page and SHALL show the rendered annotations. The steps that publish and register the component SHALL be given as a block for the adopter to fill in.

#### Scenario: Annotated component

- **WHEN** the virtual machine template created the machine 104 on `pve.example.com:8006`
- **THEN** the rendered `catalog-info.yaml` describes a component with `proxmox.com/instance: pve.example.com:8006` and `proxmox.com/vmid: '104'`, and the result links to `/proxmox/instances/pve.example.com:8006/guests/104`
