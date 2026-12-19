# search Specification

## Purpose

Defines how the resources of the configured Proxmox VE instances are found through Backstage search: what is indexed, where a result leads, who finds it, and how it is shown.

## Requirements

### Requirement: Proxmox resources are indexed for search

The system SHALL provide a module for the search backend that registers a collator for documents of the type `proxmox`. A run SHALL produce one document for every instance, node, virtual machine and container of the Proxmox connections that are available to the plugin `search`. The schedule SHALL be configurable under `search.collators.proxmox.schedule` and SHALL default to every ten minutes.

#### Scenario: Two instances

- **WHEN** the collator runs with two connections, one with two nodes and three guests and one with one node and one guest
- **THEN** it produces two instance documents, three node documents and four guest documents

#### Scenario: No connection

- **WHEN** no Proxmox connection is available to the plugin `search`
- **THEN** no collator is registered, and the log says why

#### Scenario: Schedule from configuration

- **WHEN** `search.collators.proxmox.schedule` sets a frequency of one hour
- **THEN** the collator runs every hour

### Requirement: A document says what it is and leads to its page

Each document SHALL have the name of the resource as its title, and a text that names its kind, its id, node, instance, status, tags and pool as far as they apply, so that it is found by any of them. Its location SHALL be the page of the resource on the Proxmox page, below a base path that is configurable under `search.collators.proxmox.pagePath` and defaults to `/proxmox`. The document SHALL carry the same facts as fields.

#### Scenario: Virtual machine

- **WHEN** the virtual machine 101 named `web-01` on the node `pve1` of `pve.example.com:8006` is indexed
- **THEN** the document has the title `web-01`, a text that contains "Virtual machine 101", the node, the connection title, the status and the tags, and the location `/proxmox/instances/pve.example.com%3A8006/guests/101`, the path the Proxmox page itself links to

#### Scenario: Node and instance

- **WHEN** a node and its instance are indexed
- **THEN** the node document leads to `/proxmox/instances/<instance>/nodes/<node>` and the instance document, titled with the connection title, to `/proxmox/instances/<instance>`

#### Scenario: Guest without a name

- **WHEN** a guest has no name
- **THEN** its title is its kind and id

#### Scenario: Other base path

- **WHEN** `pagePath` is `/infrastructure/proxmox`
- **THEN** every location starts with it

### Requirement: Results follow the inventory permission

The collator SHALL declare `proxmox.inventory.read` as the permission that makes its documents visible, and each document SHALL carry the resource reference of the instance, node or guest it describes, so that the search backend, when permissions are enabled, shows a result only to users for whom the permission is allowed for that resource.

#### Scenario: Denied user

- **WHEN** a user for whom `proxmox.inventory.read` is denied searches for the name of a guest
- **THEN** no Proxmox document is among the results

#### Scenario: Conditional decision

- **WHEN** the documents of two guests are indexed
- **THEN** each names its own guest as the resource to decide for, in the form the Proxmox backend resolves

### Requirement: A failing connection does not empty the index

When a connection cannot be read, the collator SHALL log which one and why and SHALL still produce the documents of the others. When no connection can be read, the run SHALL fail instead of producing no documents. Secrets SHALL NOT appear in the log.

#### Scenario: One of two fails

- **WHEN** one of two instances does not answer
- **THEN** the documents of the other are produced, and a warning names the failed connection

#### Scenario: All fail

- **WHEN** no instance answers
- **THEN** the run fails with an error that names the connections

### Requirement: Results are shown as Proxmox resources

The Proxmox frontend plugin SHALL provide a search result item for documents of the type `proxmox` that shows the title as a link to the location, the kind of resource and where it is, its status, and its tags, and that highlights the matched terms the search engine reports.

#### Scenario: Guest result

- **WHEN** the search page shows the document of a running virtual machine with two tags
- **THEN** the item links its name to the guest page and shows "Virtual machine", the id, the node and the instance, the status "running" and both tags

#### Scenario: Other documents

- **WHEN** the search page shows a document of another type
- **THEN** the item of the Proxmox plugin is not used for it
