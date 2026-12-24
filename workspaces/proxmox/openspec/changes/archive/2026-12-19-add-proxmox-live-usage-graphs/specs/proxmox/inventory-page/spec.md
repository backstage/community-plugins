# Spec Delta

## MODIFIED Requirements

### Requirement: Data is loaded on demand and can be refreshed

The page SHALL load the inventory when it is shown, SHALL show a loading placeholder until the first result arrives, SHALL offer a refresh control, and SHALL refresh automatically while it is visible: the lists every 30 seconds, the detail page of a resource every 5 seconds. While refreshing, the last result, the filters, the sorting and the current page SHALL stay as they are.

#### Scenario: First load

- **WHEN** the page is opened and the inventory has not arrived
- **THEN** a loading placeholder is shown

#### Scenario: Refresh keeps the view

- **WHEN** the inventory is refreshed while filters are active
- **THEN** the list updates in place and the filters stay active

#### Scenario: Detail page refreshes quickly

- **WHEN** the detail page of a guest has been visible for 5 seconds
- **THEN** its details are read again

#### Scenario: Lists refresh slowly

- **WHEN** a list has been visible for 5 seconds
- **THEN** the inventory has not been read again
