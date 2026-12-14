---
'@chobantonov/jsonforms-vue-renderer-common': patch
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Use native library confirmation dialogs for deleting trailing tuple items.
Localize the message, restore focus on dismissal, and invalidate requests
when the tuple changes. Use the browser dialog for nested browser modals.
