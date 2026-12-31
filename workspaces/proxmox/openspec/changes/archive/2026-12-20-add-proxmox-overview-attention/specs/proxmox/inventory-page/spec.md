# Spec Delta

## ADDED Requirements

### Requirement: The overview says what needs attention

The overview SHALL show a row "Needs attention" with one card each for the findings of the report, the nodes to maintain, and the storages running full, each linking to its tab. The cards SHALL be read when the overview is shown and again on refresh, but not periodically, each on its own: one that cannot be read SHALL say so without affecting the others or the rest of the overview.

#### Scenario: Findings

- **WHEN** the report has seven findings, of which four are guests without a backup job
- **THEN** the card says 7 findings, names the most frequent kinds with their counts, and links to the reports

#### Scenario: Nodes to maintain

- **WHEN** one node has a newer kernel installed than it runs and two nodes have updates pending
- **THEN** the card says that 1 node waits for a reboot and 2 have updates pending, and links to maintenance

#### Scenario: Storages running full

- **WHEN** one storage is 95 % full and another will be full in 12 days at its rate of growth
- **THEN** the card counts both and links to capacity

#### Scenario: Storage with room

- **WHEN** a storage is 40 % full and will be full in 200 days
- **THEN** it is not counted

#### Scenario: Nothing to do

- **WHEN** the report has no findings
- **THEN** its card says so and is not marked as a warning

#### Scenario: One part fails

- **WHEN** the maintenance cannot be read
- **THEN** its card says that it could not be read, and the other two cards and the rest of the overview are shown

#### Scenario: Still loading

- **WHEN** the capacity has not arrived
- **THEN** its card shows a placeholder while the rest of the overview is shown

#### Scenario: Refresh

- **WHEN** the user refreshes the overview
- **THEN** the three cards are read again
