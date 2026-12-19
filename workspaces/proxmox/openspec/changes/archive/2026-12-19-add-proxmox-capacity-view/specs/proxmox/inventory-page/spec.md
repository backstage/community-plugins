# Spec Delta

## ADDED Requirements

### Requirement: Capacity is a tab of the page

The Proxmox page SHALL offer "Capacity" as a tab next to its lists, with a path of its own below the page, `capacity`.

#### Scenario: Selecting the tab

- **WHEN** the user selects "Capacity"
- **THEN** the path ends in `/capacity` and the capacity is shown instead of a list

#### Scenario: Opening the path

- **WHEN** the user opens `/proxmox/capacity`
- **THEN** the "Capacity" tab is selected
