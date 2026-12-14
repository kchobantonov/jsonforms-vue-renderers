---
'@chobantonov/jsonforms-vue-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-extended-renderers': patch
'@chobantonov/jsonforms-vue-antdv-webcomponent': patch
'@chobantonov/jsonforms-vue-shadcn-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-extended-renderers': patch
'@chobantonov/jsonforms-vue-shadcn-webcomponent': patch
'@chobantonov/jsonforms-vue-vuetify-extended-renderers': patch
'@chobantonov/jsonforms-vue-vuetify-webcomponent': patch
---

Expose a validity-change event on all Vue web components and resolved Vue forms so hosts can observe pending edits, schema errors, and additional errors independently of data changes.

Keep shadcn-vue text and multiline fields focusable when readonly if `separateReadonlyFromDisabled` is enabled.
