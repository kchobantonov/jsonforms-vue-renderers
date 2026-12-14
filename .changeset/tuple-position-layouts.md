---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Render authored tuple layouts through the normal Vue layout registry. Preserve
the data index, label, and rule of each positioned field, show diagnostics for
invalid scopes, and report validation errors for omitted positions at the
tuple boundary.
