---
'@chobantonov/jsonforms-vue-extended-renderers': minor
'@chobantonov/jsonforms-vue-antdv-renderers': minor
'@chobantonov/jsonforms-vue-shadcn-renderers': minor
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': minor
---

Use portable horizontal layout sizing across the Vue renderer families. Set child spans, weights, and fixed widths under `options.layout`, and configure grid columns, gaps, and wrapping on the layout. Migrate numeric child `options.columns` to `options.layout.span` and set `wrap: true` on rows that should wrap. Hidden children release their space while siblings keep their state.
