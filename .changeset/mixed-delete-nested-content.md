---
'@chobantonov/jsonforms-vue-renderer-common': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Warn when a mixed-tree deletion will also remove nested content. The warning
uses the translatable `mixed.deleteNested` message in all three renderer families.
