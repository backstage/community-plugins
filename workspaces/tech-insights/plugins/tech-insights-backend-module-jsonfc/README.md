# Tech Insights Backend JSON Rules engine fact checker module

This is an extension to module to tech-insights-backend plugin, which provides basic framework and functionality to implement tech insights within Backstage.

This module provides functionality to run checks against a [json-rules-engine](https://github.com/CacheControl/json-rules-engine) and provide boolean logic by simply building checks using JSON conditions.

## Getting started

To add this FactChecker into your Tech Insights you need to install the module into your backend application:

```bash
# From your Backstage root directory
yarn --cwd packages/backend add @backstage-community/plugin-tech-insights-backend-module-jsonfc
```

### Add to the backend

```ts title="packages/backend/src/index.ts"
backend.add(
  import('@backstage-community/plugin-tech-insights-backend-module-jsonfc'),
);
```

Looking for the old backend system docs? Visit [here](./docs/old-backend-system.md).

## Adding checks in config

Example:

```yaml title="app-config.yaml"
techInsights:
  factChecker:
    checks:
      groupOwnerCheck:
        type: json-rules-engine
        name: Group Owner Check
        description: Verifies that a group has been set as the spec.owner for this entity
        factIds:
          - entityOwnershipFactRetriever
        rule:
          conditions:
            all:
              - fact: hasGroupOwner
                operator: equal
                value: true
```

### More than one `factIds` for a check

When more than one is supplied, the requested fact **MUST** be present in at least one of the fact retrievers. The check merges all facts from the listed retrievers into a single object before evaluating conditions. As long as fact names do not collide, the order of `factIds` does not affect the result. When several retrievers expose facts under the same name, the merge is last-write-wins in `factIds` order; see the next section for an explicit alternative.

### Combining facts from multiple retrievers with `params.factRetrieverId`

When two retrievers listed in a check's `factIds` publish a fact under the same key, the last-write-wins merge described above hides one value behind the other. To compare both values in the same check, set `params.factRetrieverId` on each condition to the id of the retriever whose value it should read:

```yaml title="app-config.yaml"
techInsights:
  factChecker:
    checks:
      bothMigrationsComplete:
        type: json-rules-engine
        name: Both migrations complete
        factIds:
          - migrationStatus.a
          - migrationStatus.b
        rule:
          conditions:
            all:
              - fact: completed
                params:
                  factRetrieverId: migrationStatus.a
                operator: equal
                value: true
              - fact: completed
                params:
                  factRetrieverId: migrationStatus.b
                operator: equal
                value: true
```

Notes:

- `params.factRetrieverId` must reference a retriever listed in the check's `factIds`; otherwise the check fails with a clear error at run time.
- Conditions without `params.factRetrieverId` keep the legacy merge behaviour, so existing checks are unaffected.
- If the named retriever did not produce the referenced fact, the check is skipped, the same path as any other missing fact.

### Adding filter in check

Filters allow you to selectively run checks only on entities that match specific criteria. This is useful when you want different checks to apply to different types of entities.

Filters are defined using the `filter` property in your check configuration. The filter can match entity properties using dot notation to access nested fields.

#### Basic Filter (AND logic within filter)

When multiple fields are specified in a single filter object, ALL conditions must match (AND logic):

```yaml title="app-config.yaml"
techInsights:
  factChecker:
    checks:
      groupOwnerCheck:
        type: json-rules-engine
        name: Group Owner Check
        description: Verifies that a group has been set as the spec.owner for this entity
        factIds:
          - entityOwnershipFactRetriever
        filter:
          kind: component
          spec.lifecycle: production
        rule:
          conditions:
            all:
              - fact: hasGroupOwner
                operator: equal
                value: true
```

This check will only run on entities where `kind` is "component" **AND** `spec.lifecycle` is "production".

#### Combining filters and excluding entities

Check filters are
[filter predicates](https://backstage.io/docs/features/software-catalog/catalog-customization#entity-predicate-queries),
the same syntax Backstage uses elsewhere to select entities. Use `$all` to
require every filter in a list, `$any` to require at least one, and `$not` to
negate a single filter. Each operator must be the only key in its object, and
operators can be nested. Property values can use matchers such as `$in` (any of
several values), `$contains` (an entity list contains a value), `$exists` and
`$hasPrefix`. String comparisons ignore case.

```yaml title="app-config.yaml"
techInsights:
  factChecker:
    checks:
      productionServicesCheck:
        type: json-rules-engine
        name: Production Services Check
        description: Checks production services and websites, except generated ones
        factIds:
          - entityOwnershipFactRetriever
        filter:
          $all:
            - kind: component
              spec.lifecycle: production
            - spec.type:
                $in: [service, website]
            - $not:
                metadata.tags:
                  $contains: generated
        rule:
          conditions:
            all:
              - fact: hasGroupOwner
                operator: equal
                value: true
```

A missing property does not match a field condition, so a production service
without tags still qualifies here. `$all: []` matches every entity and
`$any: []` matches none. Keys with dots, such as annotation names, are resolved
as well, for example
`metadata.annotations.github.com/project-slug: { $exists: true }`.

#### Deprecated filter forms

Filters written before filter predicates were supported still work, but these
forms are deprecated and will be removed in a future release:

| Deprecated form                                             | Filter predicate                          |
| ----------------------------------------------------------- | ----------------------------------------- |
| A list of filters: `[{ kind: api }, { kind: system }]`      | `$any: [{ kind: api }, { kind: system }]` |
| A list of values: `kind: [component, api]`                  | `kind: { $in: [component, api] }`         |
| A value matched in an entity list: `metadata.tags: backend` | `metadata.tags: { $contains: backend }`   |

#### Invalid filters

Keys that contain dots can be written dotted or quoted, for example
`metadata.annotations.backstage.io/techdocs-ref` or
`metadata.annotations['backstage.io/techdocs-ref']`. A key must be quoted if a
part of it is all digits, for example `metadata.labels['2024']` or
`metadata.labels['v1.0']`, because a segment like `.2024`, `.0` or `[1]` reads
as an array index. Array indexes are not supported.

A check with an invalid filter, for example with an unknown operator, an array
index, or a list value that is not a string, number or boolean, is skipped. The
checker logs one warning per invalid filter at startup, naming the property or
operator at fault.

> **Note**: If the catalog or auth service is unavailable or the entity lookup fails, the checker runs all checks with valid filters as well as unfiltered checks. Invalid filters are still skipped.

## Custom operators

json-rules-engine supports a limited [number of built-in operators](https://github.com/CacheControl/json-rules-engine/blob/master/docs/rules.md#operators) that can be used in conditions. You can add your own operators by adding them to the `operators` array in the `JsonRulesEngineFactCheckerFactory` constructor. For example:

```diff
+ import { Operator } from 'json-rules-engine';

const myFactCheckerFactory = new JsonRulesEngineFactCheckerFactory({
   checks: [],
   logger: env.logger,
+  operators: [ new Operator("startsWith", (a, b) => a.startsWith(b) ]
})
```

And you can then use it in your checks like this:

```js
...
rule: {
  conditions: {
    any: [
      {
        fact: 'version',
        operator: 'startsWith',
        value: '12',
      },
    ],
  },
}
```

## Configuring additional data store

This setup requires checks to be provided using the config.

By default, this implementation comes with an in-memory storage to store checks. You can inject an additional data store by adding an implementation of `TechInsightCheckRegistry` into the constructor options when creating a `JsonRulesEngineFactCheckerFactory`. That can be done as follows

```diff
 const myTechInsightCheckRegistry: TechInsightCheckRegistry<MyCheckType> = // snip
 const myFactCheckerFactory = new JsonRulesEngineFactCheckerFactory({
   checks: [],
   logger: env.logger,
+  checkRegistry: myTechInsightCheckRegistry
 }),

```
