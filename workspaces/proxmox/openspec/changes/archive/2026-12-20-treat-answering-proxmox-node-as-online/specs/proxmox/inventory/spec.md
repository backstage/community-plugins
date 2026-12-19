# Spec Delta

## ADDED Requirements

### Requirement: A node that answers is online

When the cluster reports no status for a node, or reports `unknown`, the system SHALL report the node as `online` if the node answers a request for its own status, and as `unknown` if it does not. A status the cluster reports SHALL be passed on unchanged. This SHALL hold for the inventory and for the details of a single node.

#### Scenario: Node without a status answers

- **WHEN** the cluster lists a node without a status and the node answers with its figures
- **THEN** the inventory lists the node as `online` with those figures, and counts it among the online nodes of its instance

#### Scenario: Node without a status does not answer

- **WHEN** the cluster lists a node without a status and the node refuses or does not answer
- **THEN** the node is listed as `unknown`

#### Scenario: Offline node

- **WHEN** the cluster reports a node as `offline`
- **THEN** it is listed as `offline` and is not asked

#### Scenario: Page of the node

- **WHEN** the details of a node without a status are read and the node answers
- **THEN** the details say `online`
