# Spec Delta

## MODIFIED Requirements

### Requirement: Details are loaded on demand and can be refreshed

The views SHALL load the details when they are shown, SHALL show a loading placeholder until the first result arrives, SHALL offer a refresh control, and SHALL refresh automatically while they are visible: the "Proxmox" tab every 5 seconds, the Overview card every 30 seconds. While refreshing, the last result SHALL stay visible.

#### Scenario: First load

- **WHEN** the card is rendered and the details have not arrived yet
- **THEN** a placeholder is shown in place of the values

#### Scenario: Manual refresh

- **WHEN** the user activates the refresh control
- **THEN** the details are read again and the values update without the view being emptied in between

#### Scenario: Tab refreshes quickly

- **WHEN** the "Proxmox" tab has been visible for 5 seconds
- **THEN** the details are read again

#### Scenario: Card refreshes slowly

- **WHEN** the Overview card has been visible for 5 seconds
- **THEN** the details have not been read again
