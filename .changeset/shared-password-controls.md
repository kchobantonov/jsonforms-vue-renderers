---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Handle both schema-driven and UI-driven password presentation across all three
renderer families. Use separate localized reveal and clear actions, mask
password table cells, and present bounded one-time codes in character boxes.
