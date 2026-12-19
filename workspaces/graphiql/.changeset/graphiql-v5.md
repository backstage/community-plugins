---
'@backstage-community/plugin-graphiql': minor
---

Upgraded to GraphiQL v5, which replaces the CodeMirror editor with Monaco. The plugin now requires `graphql` version 16.11.0 or later. The GraphiQL page now fills the available height, and the plugin exports its own `GraphiQLPlugin` type for endpoint plugins, so it no longer exposes `@graphiql/react` types.
