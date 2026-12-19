# Spec Delta

## MODIFIED Requirements

### Requirement: The inventory API only reads

The system SHALL issue only read requests to Proxmox for the inventory API.

#### Scenario: Requests issued

- **WHEN** the inventory is requested
- **THEN** every request to Proxmox uses the `GET` method

## ADDED Requirements

### Requirement: What was read from Proxmox is shared for a short time

The system SHALL keep what it read from Proxmox for the inventory, per connection, for `proxmox.inventory.cacheSeconds` (10 by default; `0` turns it off) and SHALL answer requests in that time from it, whoever asks. Requests that arrive during a read SHALL share that read. A read that failed SHALL NOT be kept. The permission decision and the catalog entities of the caller SHALL be applied per request and SHALL NOT be kept.

#### Scenario: Two users within the time

- **WHEN** two users request the inventory within the configured time
- **THEN** Proxmox is asked once, and each user sees the entities and resources they may see

#### Scenario: After the time

- **WHEN** the inventory is requested after the configured time has passed
- **THEN** Proxmox is asked again

#### Scenario: At the same moment

- **WHEN** two requests arrive while Proxmox is being asked
- **THEN** Proxmox is asked once

#### Scenario: Unreachable instance

- **WHEN** an instance could not be read
- **THEN** the next request asks it again

#### Scenario: Turned off

- **WHEN** `proxmox.inventory.cacheSeconds` is `0`
- **THEN** every request asks Proxmox

### Requirement: A fresh read can be asked for, and follows changes through Backstage

`GET /inventory?fresh=true` SHALL read from Proxmox whatever is kept, and SHALL keep the new answer. A power action through the plugin and every Proxmox scaffolder action SHALL make the system forget what it kept when they end.

#### Scenario: Fresh

- **WHEN** the inventory is requested with `fresh=true` right after another request
- **THEN** Proxmox is asked again

#### Scenario: After a power action

- **WHEN** a guest is started through the plugin and the inventory is requested right after
- **THEN** Proxmox is asked again

#### Scenario: After a scaffolder action

- **WHEN** `proxmox:create-vm` has run and the inventory is requested right after
- **THEN** Proxmox is asked again
