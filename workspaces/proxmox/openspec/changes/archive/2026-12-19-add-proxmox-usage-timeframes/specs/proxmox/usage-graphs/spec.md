# Spec Delta

## ADDED Requirements

### Requirement: Graphs can show longer timeframes

The usage section SHALL offer to show the last hour, day, week, month or year, and SHALL open with the last hour. When another timeframe is chosen, all graphs of the section SHALL be drawn from the history of that timeframe and SHALL show a loading placeholder until it has been read. Timeframes longer than an hour SHALL show only what Proxmox recorded, with dates on the time axis.

#### Scenario: Choosing a week

- **WHEN** the user chooses "Week" on the tab of a virtual machine
- **THEN** the history of the last week is read and the graphs show it, with dates on the time axis

#### Scenario: While the timeframe is read

- **WHEN** a timeframe was chosen and its history has not arrived
- **THEN** the graph cards show a loading placeholder and not the graphs of the timeframe before

#### Scenario: Back to the hour

- **WHEN** the user chooses "Hour" again
- **THEN** the graphs show the last hour and move with the live values again

#### Scenario: Every detail view

- **WHEN** the usage section of a guest, a group of guests, a node or an instance is shown, on the "Proxmox" tab or on the Proxmox page
- **THEN** it offers the timeframes

## MODIFIED Requirements

### Requirement: Graphs move with live values

While a detail view is visible and shows the last hour, each graph SHALL append a point for every reading of the live details and SHALL drop points older than one hour. Rates that Proxmox reports as counters (network and disk I/O of guests) SHALL be derived from the difference between two consecutive readings. Series for which the live details have no value (for example the network of a node) SHALL advance by re-reading the history once a minute.

#### Scenario: New reading

- **WHEN** the live details are read again five seconds after the previous reading
- **THEN** the CPU and memory graphs each have one more point at the right edge

#### Scenario: Network rate from counters

- **WHEN** two consecutive readings of a guest five seconds apart report 1,000,000 and 1,500,000 received bytes
- **THEN** the network graph gains a point of 100,000 bytes per second for incoming traffic

#### Scenario: Counter reset

- **WHEN** a counter is lower than in the previous reading because the guest was restarted
- **THEN** no point is added for that interval instead of a negative rate

#### Scenario: Page hidden

- **WHEN** the browser tab is not visible
- **THEN** no readings are made, and the graphs continue with a gap when it becomes visible again

#### Scenario: New reading while a week is shown

- **WHEN** the live details are read again while the graphs show the last week
- **THEN** the graphs do not gain a point

### Requirement: Missing data is explained

A graph card without any recorded value SHALL say that no data is available instead of showing an empty chart, and SHALL say why when the reason is known: the object is stopped or offline, or the figure is not reported for this kind of object. For a timeframe longer than an hour it SHALL name the timeframe without data. A failure to read the history SHALL be shown inside the usage section with a way to retry, and SHALL NOT hide the other details.

#### Scenario: Stopped guest

- **WHEN** the tab is shown for a guest that was stopped for the whole hour
- **THEN** its graph cards state that there is no usage data while the guest is stopped

#### Scenario: Disk usage of a virtual machine

- **WHEN** Proxmox reports no disk usage for a virtual machine
- **THEN** the disk usage card states that Proxmox does not report it for this virtual machine

#### Scenario: History cannot be read

- **WHEN** reading the usage history fails
- **THEN** the usage section shows the reason and a retry control, and the status and configuration sections stay visible

#### Scenario: Nothing recorded in a month

- **WHEN** the last month is shown for a guest for which Proxmox recorded nothing in that time
- **THEN** its graph cards state that Proxmox has recorded no data for the last month
