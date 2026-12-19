# Spec Delta

## ADDED Requirements

### Requirement: The overview shows the health of every instance

The overview SHALL show a card per instance with its title linking to its page, its health level with the status circle, its quorum, how many of its nodes are online, the state of its HA services, and the health of Ceph where it runs. The health SHALL be read per instance when the overview is shown and again on refresh, but not periodically. A card whose health cannot be read SHALL say so without affecting the others.

#### Scenario: Healthy cluster

- **WHEN** an instance has quorum, all nodes online and its HA services started
- **THEN** its card shows a green circle with "healthy", "quorate", the nodes online and the number of services

#### Scenario: Trouble

- **WHEN** an instance has a node offline and an HA service in the state `error`
- **THEN** its card shows "critical", names the offline node and the service with its state

#### Scenario: Standalone node

- **WHEN** an instance is a single node without a cluster
- **THEN** its card says that quorum is not needed, and shows no Ceph line

#### Scenario: Instance that could not be read

- **WHEN** the inventory could not read an instance
- **THEN** its card says so with the error, and its health is not requested

#### Scenario: Health refused

- **WHEN** the health of an instance cannot be read, for example because the user's permission does not cover the instance
- **THEN** its card says that the health could not be read, and the other cards are shown

#### Scenario: Opening an instance

- **WHEN** the user selects the title of a card
- **THEN** the page of that instance is opened
