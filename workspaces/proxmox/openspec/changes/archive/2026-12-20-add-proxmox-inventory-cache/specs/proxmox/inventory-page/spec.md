# Spec Delta

## ADDED Requirements

### Requirement: Refreshing asks for a fresh inventory

The refresh button of the Proxmox page SHALL ask the backend for a fresh inventory. The periodic refresh and the first read SHALL NOT.

#### Scenario: Refresh button

- **WHEN** the user selects the refresh button
- **THEN** the inventory is requested with `fresh=true`

#### Scenario: Periodic refresh

- **WHEN** the page reads the inventory again by itself
- **THEN** it is requested without `fresh`
