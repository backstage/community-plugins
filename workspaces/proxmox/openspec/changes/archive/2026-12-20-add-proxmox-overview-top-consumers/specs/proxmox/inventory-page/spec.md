# Spec Delta

## ADDED Requirements

### Requirement: The overview names the top consumers

The overview SHALL list the five running guests that use the most CPU, ranked by cores in use, and the five that use the most memory, ranked by bytes in use, each with its name linking to its page, its node and its usage. Templates and guests that are not running SHALL NOT be listed. A list SHALL be left out when no running guest reports that usage.

#### Scenario: Ranked by cores in use

- **WHEN** a guest with 2 CPUs is at 90 % and a guest with 16 CPUs is at 50 %
- **THEN** the guest with 16 CPUs is listed first

#### Scenario: Ranked by memory in use

- **WHEN** a guest uses 1 of 2 GiB and another uses 8 of 64 GiB
- **THEN** the guest that uses 8 GiB is listed first

#### Scenario: More than five

- **WHEN** eight guests run
- **THEN** each list has five rows

#### Scenario: Stopped guest

- **WHEN** a guest is stopped
- **THEN** it is in neither list

#### Scenario: Nothing reported

- **WHEN** no running guest reports its usage
- **THEN** the section is not shown

#### Scenario: Opening a guest

- **WHEN** the user selects the name of a guest
- **THEN** the page of that guest is opened
