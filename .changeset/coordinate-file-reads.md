---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-extended-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-extended-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Use a shared single-file read lifecycle. Clear and picker cancellation
invalidate pending reads, and Button actions cannot consume the form while an
attachment is being read. Support explicitly selected URI file pickers, explicit accept filters,
and size limits measured in file bytes before encoding.
