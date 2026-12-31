# Spec Delta

## ADDED Requirements

### Requirement: Guests can be filtered by owner

The guests list SHALL offer a filter "Owner" with the owners that occur in the inventory and an entry "My teams and me", which SHALL select the guests owned by the signed-in user or by a group the user belongs to. The filter SHALL combine with the other filters and SHALL be part of the address as `owner`.

#### Scenario: My teams

- **WHEN** the user belongs to `group:default/team-a` and selects "My teams and me"
- **THEN** only guests owned by `group:default/team-a` or by the user are listed, and the address has `owner=mine`

#### Scenario: A named owner

- **WHEN** the user selects the owner `group:default/ops`
- **THEN** only guests owned by that group are listed

#### Scenario: Direct link

- **WHEN** `/proxmox/guests?owner=mine&status=running` is opened
- **THEN** the running guests of the user's teams are listed

#### Scenario: Backend without owners

- **WHEN** the backend does not report owners
- **THEN** the filter offers "My teams and me" only, and selecting it lists nothing

### Requirement: The overview counts the guests of the user's teams

The overview SHALL show a card "Owned by my teams" with how many of the guests owned by the signed-in user or their groups run, linking to the guests list filtered to them. The card SHALL be left out when the user owns no guest.

#### Scenario: Some guests

- **WHEN** the user's teams own three guests of which two run
- **THEN** the card says "2 / 3" and links to `/proxmox/guests?owner=mine`

#### Scenario: None

- **WHEN** the user's teams own no guest
- **THEN** the card is not shown
