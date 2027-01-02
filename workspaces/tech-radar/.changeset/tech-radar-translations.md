---
'@backstage-community/plugin-tech-radar': minor
---

All texts in the plugin can now be translated. They come from the new `techRadarTranslationRef`, exported from `@backstage-community/plugin-tech-radar/alpha`. The default English texts are unchanged.

The `pageTitle` config of the `page:tech-radar` extension no longer has a default. When it isn't set, the title comes from the `page.radarTitle` message. If you override the extension and read `config.pageTitle`, handle `undefined`.
