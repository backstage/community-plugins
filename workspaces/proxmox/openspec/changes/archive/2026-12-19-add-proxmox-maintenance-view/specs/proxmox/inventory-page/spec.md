# Spec Delta

## ADDED Requirements

### Requirement: Maintenance is a tab of the page

The Proxmox page SHALL offer "Maintenance" as a tab next to its lists, with a path of its own below the page, `maintenance`.

#### Scenario: Selecting the tab

- **WHEN** the user selects "Maintenance"
- **THEN** the path ends in `/maintenance` and the maintenance view is shown instead of a list

#### Scenario: Opening the path

- **WHEN** the user opens `/proxmox/maintenance`
- **THEN** the "Maintenance" tab is selected
