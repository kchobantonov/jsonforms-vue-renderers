---
'@chobantonov/jsonforms-vue-renderer-common': patch
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-renderers': patch
'@chobantonov/jsonforms-vue-antdv-extended-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-extended-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
---

Share collection panel state and diagnostics through the headless Vue renderer package. Render the array panel toggle and error-reveal action with the selected UI library's buttons. Use library buttons for attachment removal and compact file feedback.

Move shared standard-renderer behavior into the common package, including
password options, mixed values, groups, collections, and choice cards. Keep
the existing exports available from the extended package. Use UI-library
surfaces and actions for choice cards.

Move one-of branch selection into renderer common and use each renderer
family’s own field, select, tabs, and dialog. Let portable layouts and group
regions receive layout primitives and disclosure buttons from the renderer
family.
