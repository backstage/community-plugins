## Purpose

Defines the example software templates that make every Proxmox action reachable and testable from the Backstage scaffolder UI, so that each registered action has a manual smoke test against the local Proxmox dev instances.

## Requirements

### Requirement: One software template per Proxmox action

The system SHALL ship exactly one software template for each registered Proxmox action, and that template SHALL execute exactly one step, invoking its action by the action's registry id. The system MAY additionally ship showcase templates that chain several steps; a showcase template SHALL NOT count as any action's per-action template.

#### Scenario: Coverage

- **WHEN** the shipped single-step templates are compared with the registered Proxmox actions
- **THEN** every action has exactly one such template and every one of them targets exactly one action

#### Scenario: Template names identify their action

- **WHEN** a template is listed in the scaffolder
- **THEN** its title names the Proxmox operation it performs and its description states which action it invokes

#### Scenario: A showcase template does not displace a per-action template

- **WHEN** a showcase template invokes an action that also has its own single-step template
- **THEN** both templates are shipped and the per-action coverage is still exactly one template per action

### Requirement: Templates surface action inputs as parameters

Each per-action template SHALL expose its action's inputs as scaffolder parameters, marking as required exactly the inputs the action requires, and SHALL pass them through to the action step unchanged. Optional inputs SHALL be omitted from the action input when the user leaves them blank rather than passed as empty values. A showcase template SHALL expose only the parameters its own steps need, and MAY supply the remaining action inputs itself.

#### Scenario: Filling in only required parameters

- **WHEN** a user runs the create-VM template supplying only the required parameters
- **THEN** the action is invoked with only those inputs and the VM is created with Proxmox defaults for the rest

#### Scenario: Leaving an optional parameter blank

- **WHEN** a user leaves an optional numeric or text parameter blank
- **THEN** that field is absent from the action input rather than sent as an empty value

#### Scenario: A showcase template supplies its own inputs

- **WHEN** a showcase template runs a step whose action input it sets itself rather than collecting from the user
- **THEN** that value is passed to the action and no parameter for it is shown

### Requirement: Templates report action results

Each template SHALL declare outputs that surface the identifying values its action returns, such as the VMID, node, pool id, task identifier and connection title, so a user can confirm what was changed without leaving Backstage.

#### Scenario: Successful run

- **WHEN** a template completes successfully
- **THEN** the scaffolder result page shows the identifying values returned by the action

#### Scenario: Failed run

- **WHEN** the action fails
- **THEN** the template run is marked failed and the step log contains the action's error message

### Requirement: Templates are registered in the catalog and usable against the dev instances

The templates SHALL be registered as catalog locations in the app configuration so they appear in the scaffolder without further setup, and their default parameter values SHALL match the resources seeded by the repository's Proxmox dev environments, so that a developer with a running dev instance can execute them unchanged.

#### Scenario: Templates appear after backend start

- **WHEN** the backend starts with the shipped configuration
- **THEN** the Proxmox templates are listed in the scaffolder

#### Scenario: Defaults match the dev environment

- **WHEN** a template offering a node, storage or pool parameter is opened
- **THEN** its defaults are values that exist in the seeded dev instances

### Requirement: Templates are owned and typed consistently

Each template SHALL declare an owner and a type so it can be filtered in the scaffolder alongside the repository's existing example template.

#### Scenario: Filtering templates

- **WHEN** a user filters the scaffolder by the Proxmox templates' type
- **THEN** all Proxmox templates are listed together

### Requirement: A showcase template demonstrates starting several tasks and awaiting them together

The system SHALL ship a template that creates more than one Proxmox resource without waiting for each, then awaits all of the resulting tasks in a single step with `proxmox:wait-for-tasks`. The template SHALL pass the task identifiers its create steps returned into the awaiting step, and SHALL fail if any of those tasks fails.

#### Scenario: Creating two VMs and awaiting both

- **WHEN** the showcase template is run
- **THEN** both VMs are requested before either is awaited
- **AND** a single step awaits both tasks
- **AND** the run reports both VMIDs

#### Scenario: One of the created resources fails

- **WHEN** one of the create steps starts a task that Proxmox later fails
- **THEN** the awaiting step fails the run and names the failed task

#### Scenario: Dry-running the showcase

- **WHEN** the showcase template is dry-run
- **THEN** the create steps are skipped because they are not read-only
- **AND** the awaiting step receives the placeholder values the dry run substitutes for their outputs, ignores them, and succeeds without polling Proxmox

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

### Requirement: The virtual machine request sets up access

The "Request a virtual machine" template SHALL ask for a user, public SSH keys and the network configuration of the machine, all optional, and SHALL apply them through cloud-init together with the size. It SHALL NOT ask for a password.

#### Scenario: Keys given

- **WHEN** the requester enters a user and a public key
- **THEN** the cloned machine is configured with that user and key

#### Scenario: Nothing given

- **WHEN** the requester leaves user, keys and network empty
- **THEN** no cloud-init setting is sent, and the machine is created as before

### Requirement: The virtual machine request reports the address

The "Request a virtual machine" template SHALL offer to wait for the address of the machine. When the requester starts the machine and asks for it, the template SHALL wait for the address and show it in its result; otherwise it SHALL NOT wait.

#### Scenario: Started and waited for

- **WHEN** the requester chooses to start the machine and to wait for its address
- **THEN** the result shows the IP address the machine reports

#### Scenario: Not started

- **WHEN** the machine is not started
- **THEN** the template does not wait, and the result says that there is no address yet

### Requirement: Self-service templates resize a guest

The repository SHALL ship the self-service templates "Resize a virtual machine" and "Resize a container", of the type `proxmox-self-service`. Each SHALL ask for the guest and a size — small, medium or large — and SHALL apply the cores and memory of that size with `proxmox:update-vm-config` or `proxmox:update-container-config`. The result SHALL link to the guest on the Proxmox page and report its configuration after the change.

#### Scenario: A larger container

- **WHEN** "Resize a container" is run for a container with the size "large"
- **THEN** the container is given 4 cores and 4096 MiB of memory

#### Scenario: A smaller virtual machine

- **WHEN** "Resize a virtual machine" is run with the size "small"
- **THEN** the virtual machine is given 1 core and 1024 MiB of memory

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
