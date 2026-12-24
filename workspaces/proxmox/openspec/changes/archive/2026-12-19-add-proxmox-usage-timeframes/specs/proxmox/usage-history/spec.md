# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: The history covers the last hour`
- TO: `### Requirement: The history covers a chosen timeframe`

## MODIFIED Requirements

### Requirement: The history covers a chosen timeframe

A usage history SHALL consist of points in ascending order of time, at the resolution Proxmox recorded them, and SHALL state the kind of object and the timeframe it covers. A request MAY choose the timeframe: the last hour, day, week, month or year. Without a choice the history SHALL cover the last hour. Every way of reading a usage history SHALL accept the timeframe.

#### Scenario: Points are ordered

- **WHEN** a usage history is returned
- **THEN** every point has a time, and the times ascend

#### Scenario: No timeframe requested

- **WHEN** a request names no timeframe
- **THEN** the history covers the last hour and says so

#### Scenario: A week requested

- **WHEN** a request asks for the timeframe `week`
- **THEN** Proxmox is asked for the history of the last week, and the response states the timeframe `week`

#### Scenario: A week of an instance

- **WHEN** the history of an instance is requested for the timeframe `week`
- **THEN** the histories of its nodes for the last week are combined point by point

#### Scenario: Other time range requested

- **WHEN** a request asks for a time range other than the last hour, day, week, month or year
- **THEN** the request is rejected as invalid and nothing is asked of Proxmox
