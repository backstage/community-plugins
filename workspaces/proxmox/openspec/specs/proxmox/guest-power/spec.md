# guest-power Specification

## Purpose

Defines how signed-in users start, shut down, reboot and stop Proxmox VE virtual machines and containers from the Backstage views: the permission that allows it, the backend API with its access rules and audit trail, and the menu, confirmation and feedback in the frontend.

## Requirements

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

### Requirement: The power state is changed by entity or by address

The system SHALL expose endpoints that accept one of the power actions `start`, `shutdown`, `reboot` and `stop` for: the guest a catalog entity refers to; a guest of the guest group of an entity; and a guest addressed by instance and id. They SHALL reject any other action as invalid input, SHALL reject requests without user credentials, and SHALL reject templates. They SHALL locate the guest by id, wherever it runs.

#### Scenario: Start by entity

- **WHEN** an allowed user posts the action `start` for an entity annotated with `proxmox.com/vmid: "101"`
- **THEN** Proxmox is asked to start guest 101 on the node it is on

#### Scenario: Container

- **WHEN** an allowed user posts `reboot` for an entity that refers to a container
- **THEN** Proxmox is asked to reboot that container

#### Scenario: Unknown action

- **WHEN** the action `suspend` or no action is posted
- **THEN** the request fails with an input error listing the accepted actions, and nothing is sent to Proxmox

#### Scenario: Template

- **WHEN** a power action is posted for a template
- **THEN** the request fails with an input error stating that templates cannot be started or stopped

#### Scenario: Entity is not a guest

- **WHEN** a power action is posted for an entity that refers to a node, an instance or a guest group as a whole
- **THEN** the request fails with an input error and nothing is sent to Proxmox

### Requirement: Power requests need what reading the guest needs

In addition to the power permission, a request by entity SHALL only be served when the catalog returns the entity to the caller; a request for a member of a group only when the guest currently belongs to that entity's group; and a request by instance and id only when the caller also has the `proxmox.inventory.read` permission.

#### Scenario: Entity not readable

- **WHEN** a user with the power permission posts an action for an entity the catalog does not return to them
- **THEN** the request fails with a not-found error and nothing is sent to Proxmox

#### Scenario: Guest outside the group

- **WHEN** a user posts an action for guest 300 through an entity whose group consists of 101 and 102
- **THEN** the request fails with a not-found error and nothing is sent to Proxmox

#### Scenario: By address without the inventory permission

- **WHEN** a user with the power permission but without `proxmox.inventory.read` posts an action by instance and id
- **THEN** the request fails with a not-allowed error and nothing is sent to Proxmox

### Requirement: The outcome is reported

The system SHALL wait a short, bounded time for the Proxmox task of a power request. The response SHALL name the guest, the action and the task, and SHALL say whether the task finished. A task that ends with a failure within that time, and a request Proxmox rejects, SHALL fail the request with Proxmox's reason and without secrets. A task that is still running after that time SHALL NOT be an error.

#### Scenario: Task finishes

- **WHEN** the start task ends successfully within the waiting time
- **THEN** the response reports the action as finished

#### Scenario: Task takes longer

- **WHEN** a shutdown is still in progress after the waiting time
- **THEN** the response reports the action as not finished yet, with the task id

#### Scenario: Task fails

- **WHEN** the start task ends with the exit status `no bootable device`
- **THEN** the request fails with an error that contains that exit status

#### Scenario: Missing Proxmox privilege

- **WHEN** Proxmox rejects the request because the connection lacks `VM.PowerMgmt`
- **THEN** the request fails with a not-allowed error that names the connection and contains no secret

### Requirement: Power requests are audited

The system SHALL record an audit event for every power request that passes authentication, with the acting user, the action, the instance, the guest id and, when given, the entity, and SHALL mark the event as succeeded or failed.

#### Scenario: Successful request

- **WHEN** a user reboots guest 101
- **THEN** an audit event for the power change of guest 101 with the action `reboot` is recorded as succeeded

#### Scenario: Denied request

- **WHEN** a user without the permission tries to stop guest 101
- **THEN** an audit event for that attempt is recorded as failed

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

### Requirement: Interrupting a guest needs confirmation

The views SHALL ask for confirmation before shutting down, rebooting or stopping a guest, naming the guest and the action, and SHALL send nothing when the user cancels. The confirmation of Stop SHALL state that the guest is stopped immediately, without shutting down its operating system. Start SHALL be sent without confirmation.

#### Scenario: Confirm a reboot

- **WHEN** the user chooses Reboot and confirms
- **THEN** the reboot is requested

#### Scenario: Cancel

- **WHEN** the user chooses Stop and cancels the confirmation
- **THEN** nothing is requested and the view is unchanged

### Requirement: The views report what happened

After a power request the views SHALL state the outcome in place: that the action finished, that it was requested and is still in progress, or that it failed with the reason given by the backend. They SHALL read the details again after a request, and SHALL prevent a second request while one is being sent.

#### Scenario: Finished

- **WHEN** a start request reports that it finished
- **THEN** the view states that the guest was started and shows the new status

#### Scenario: Still running

- **WHEN** a shutdown request reports that it has not finished
- **THEN** the view states that the shutdown was requested

#### Scenario: Failure

- **WHEN** a request fails
- **THEN** the view shows the reason and the guest's details stay visible
