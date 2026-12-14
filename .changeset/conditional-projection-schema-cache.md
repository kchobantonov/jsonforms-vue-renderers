---
'@chobantonov/jsonforms-vue-extended-renderers': patch
---

Cache conditional field discovery by schema and reference-root identity. Data edits still evaluate active conditions and preserve the original schema for validation. Edits that keep the same active branches reuse the presentation schema and its field layout.
