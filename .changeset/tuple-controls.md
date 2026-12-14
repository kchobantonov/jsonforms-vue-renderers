---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Add tuple rendering for positional arrays and explicitly selected fixed-length
arrays. Delegate each position to its own schema, initialize supported preceding
gaps on explicit edits, and support paginated trailing items with guarded
addition and removal.
