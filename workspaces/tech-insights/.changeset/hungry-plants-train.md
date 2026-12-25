---
'@backstage-community/plugin-tech-insights-common': minor
'@backstage-community/plugin-tech-insights-backend-module-jsonfc': minor
---

**BREAKING**: Tech Insights check filters are now [filter predicates](https://backstage.io/docs/features/software-catalog/catalog-customization#entity-predicate-queries). Use `$all`, `$any` and `$not` to combine conditions and exclude entities, and value matchers such as `$in`, `$exists`, `$contains` and `$hasPrefix`. Invalid filters are reported once at startup, and their checks are skipped.

Existing filters keep working, but a few cases change. Check your filters before upgrading:

- Numbers and strings compare loosely, so `metadata.tags: 7` matches the tag `"7"` and `spec.replicas: '3'` matches `3`.
- Paths with array indexes, such as `metadata.tags[1]` or `spec.items.0.name`, are invalid. Keys with a part that is all digits now have to be quoted, so write `metadata.labels['2024']` instead of `metadata.labels.2024`, and `metadata.labels['v1.0']` for a key like `v1.0`. Keys with dots can still be written dotted or quoted, for example `metadata.annotations['backstage.io/techdocs-ref']`.
- Value lists that contain anything other than strings, numbers or booleans, such as `['service', null]`, are invalid.
- `Check.filter` is now typed as `CheckFilter`, a filter predicate or the deprecated `LegacyCheckFilter`, and no longer accepts symbol values. Use `parseCheckFilter` to evaluate a filter against an entity.

A list of filters, a list of values (`kind: [component, api]`) and matching a value in an entity list (`metadata.tags: backend`) are deprecated. Use `$any`, `$in` and `$contains` instead.
