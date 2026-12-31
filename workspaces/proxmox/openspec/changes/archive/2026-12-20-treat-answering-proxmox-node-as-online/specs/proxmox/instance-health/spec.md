# Spec Delta

## ADDED Requirements

### Requirement: A node that answers is online for the health

When the cluster reports no status for a node, or reports `unknown`, the health SHALL ask the node for its own status, and SHALL treat it as `online` if it answers and as `unknown` if it does not.

#### Scenario: Single node without a status

- **WHEN** the only node of an instance has no status in the cluster, answers, and nothing else is wrong
- **THEN** the node is listed as `online` and the level is `ok`

#### Scenario: Node that does not answer

- **WHEN** a node without a status does not answer
- **THEN** it is listed as `unknown` and the level is `warning`
