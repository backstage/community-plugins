# Spec Delta

## ADDED Requirements

### Requirement: Guests carry the owners of their entities

The inventory SHALL list for every guest the owners of the catalog entities that refer to it, as full entity references, each once. The owner SHALL be taken from the `ownedBy` relation of an entity and, without one, from its `spec.owner`, read as a group in the namespace of the entity unless it says otherwise. A guest without an entity, and an inventory read without the catalog, SHALL have no owners.

#### Scenario: Ingested guest

- **WHEN** a guest has a catalog entity that is owned by `group:default/team-a`
- **THEN** the guest lists `group:default/team-a` as its owner

#### Scenario: Two entities, two owners

- **WHEN** a guest is referred to by a resource owned by `group:default/ops` and by a component whose group includes it, owned by `group:default/shop`
- **THEN** the guest lists both

#### Scenario: Shorthand owner

- **WHEN** an entity has no relations and its `spec.owner` is `team-a`
- **THEN** the owner is `group:default/team-a`

#### Scenario: Guest without an entity

- **WHEN** no entity refers to a guest
- **THEN** its list of owners is empty
