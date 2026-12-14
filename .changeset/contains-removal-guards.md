---
'@chobantonov/jsonforms-vue-renderer-common': patch
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Protect a satisfied `contains` minimum from restricted tuple and array
deletion. Preserve deletion of nonmatching values and use the active
validator's dialect for `minContains`.
