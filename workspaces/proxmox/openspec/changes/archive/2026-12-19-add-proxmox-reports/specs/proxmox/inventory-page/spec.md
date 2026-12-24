# Spec Delta

## ADDED Requirements

### Requirement: Reports are a tab of the page

The Proxmox page SHALL offer "Reports" as a tab next to its lists, with a path of its own below the page, `reports`.

#### Scenario: Open the tab

- **WHEN** the user selects "Reports"
- **THEN** the path ends in `/reports` and the reports are shown instead of a list

#### Scenario: Direct link

- **WHEN** the user opens `/proxmox/reports`
- **THEN** the "Reports" tab is selected
