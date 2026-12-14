---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-extended-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-extended-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Apply portable Monaco rows, auto-grow bounds, editor options, and initialization actions in Vuetify. Measure editor height from Monaco's line height and padding in all three Vue renderer families. Wait for language services to register initialization actions, and abandon pending actions when the user edits or the model changes.
