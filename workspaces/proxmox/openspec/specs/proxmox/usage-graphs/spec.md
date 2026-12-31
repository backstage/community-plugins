# usage-graphs Specification

## Purpose

Defines how the usage of Proxmox VE instances, nodes, virtual machines and containers is visualized in the frontend plugin: the graph cards that show the recent history and keep moving, the sparklines of the entity card, and the progress bars in tables and summaries.

## Requirements

### Requirement: Detail views show usage graphs

The entity "Proxmox" tab and the inventory detail pages SHALL show a "Usage" section with one graph card per resource group. For a virtual machine or container: CPU, memory, network, disk I/O and disk usage. For a node: CPU (with I/O wait), load, memory (with swap), network and root filesystem usage. For an instance: CPU, memory, network and root filesystem usage, aggregated over its nodes. Both places SHALL use the same components.

#### Scenario: Tab of a running virtual machine

- **WHEN** the tab is shown for a running virtual machine
- **THEN** it shows graph cards titled CPU, Memory, Network, Disk I/O and Disk usage

#### Scenario: Detail page of a node

- **WHEN** the inventory detail page of a node is shown
- **THEN** it shows graph cards for CPU, Load, Memory, Network and Root filesystem

#### Scenario: Detail page of an instance

- **WHEN** the inventory detail page of an instance with several nodes is shown
- **THEN** its graph cards show the figures aggregated over the nodes

### Requirement: Graphs open with the last hour

A graph SHALL be drawn from the usage history of the last hour as soon as it has been read, and SHALL show a loading placeholder until then. Each graph card SHALL state the current value next to its title.

#### Scenario: History arrives

- **WHEN** the usage history of a guest with recorded CPU usage has been read
- **THEN** the CPU graph shows a line over the last hour and the card states the current CPU usage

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

### Requirement: Graphs are readable

Graphs SHALL label the time axis with clock times and the value axis in the units the values are shown in elsewhere (percent, binary byte units, bytes per second), SHALL show the exact values and time of the point under the pointer, SHALL name each series when a card has more than one, and SHALL distinguish series by more than colour alone in that naming. Percent graphs SHALL span 0 to 100 %; memory and disk usage graphs SHALL span 0 to the total.

#### Scenario: Pointer over a graph

- **WHEN** the user moves the pointer over the network graph
- **THEN** the time and the incoming and outgoing rate of that point are shown

#### Scenario: Memory graph

- **WHEN** the memory graph of a guest with 4 GiB is shown
- **THEN** its value axis ends at 4 GiB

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

### Requirement: The entity card shows sparklines

The Overview card SHALL show a small graph of the last hour next to the CPU and the memory value of a virtual machine, container or node that has recorded usage. Sparklines SHALL have no axes, SHALL have an accessible name that states what they show, and SHALL be omitted when there is no data. The card SHALL read the history when it is shown and again once a minute while it is visible.

#### Scenario: Card of a running virtual machine

- **WHEN** the card is shown for a running virtual machine with recorded usage
- **THEN** it shows a sparkline next to the CPU value and one next to the memory value

#### Scenario: Card of a stopped container

- **WHEN** the card is shown for a container without recorded usage
- **THEN** it shows no sparklines and no placeholder for them

### Requirement: Usage is shown as progress bars

Wherever a table or summary shows a usage that has a total, it SHALL show a bar filled in proportion to the usage together with the value as text. Where there is no usage to show, the text SHALL be shown without a bar. Sorting a table by such a column SHALL keep ordering by the usage.

#### Scenario: Places with bars

- **WHEN** the inventory lists of guests, nodes and instances, the guests table of a node, the nodes table of an instance, and the status sections of the card, the tab and the detail pages are shown
- **THEN** CPU, memory, swap, disk, root filesystem and storage usage appear as bars with their value wherever these figures are shown

#### Scenario: Memory of a running guest in the list

- **WHEN** the guests list shows a guest that uses 1 GiB of 4 GiB
- **THEN** its memory cell shows a bar filled to a quarter and the text with the used and total amount

#### Scenario: Stopped guest

- **WHEN** the guests list shows a stopped guest
- **THEN** its CPU and memory cells show the configured amounts as text and no bar

#### Scenario: Sorting by a bar column

- **WHEN** the user sorts the guests list by the memory column
- **THEN** the rows are ordered by memory usage as before

### Requirement: Progress bars are accessible

A progress bar SHALL expose its value to assistive technology, SHALL change its appearance at 75 % and at 90 % of the total, and SHALL NOT rely on colour alone to tell the value.

#### Scenario: High usage

- **WHEN** a node uses 93 % of its memory
- **THEN** its memory bar is shown in the critical appearance and the text states the percentage

### Requirement: Usage visuals use Backstage UI styling

Graphs and bars SHALL take their colours, typography and spacing from the Backstage UI theme and SHALL be legible in the light and the dark theme. Graphs SHALL adapt to the width of their card.

#### Scenario: Dark theme

- **WHEN** the app uses the dark theme
- **THEN** axes, lines, bars and tooltips are legible against the dark surface

#### Scenario: Narrow window

- **WHEN** the window is narrowed
- **THEN** the graph cards wrap and each graph fills the width of its card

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
