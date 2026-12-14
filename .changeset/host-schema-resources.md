---
'@chobantonov/jsonforms-vue-antdv-webcomponent': major
'@chobantonov/jsonforms-vue-shadcn-webcomponent': major
'@chobantonov/jsonforms-vue-vuetify-webcomponent': major
'@chobantonov/jsonforms-vue-extended-renderers': patch
---

Support recursive editors within nested schema IDs and anchors. Register external schemas with Ajv and pass it through the web component’s `ajv` property. Web components now report missing references without fetching schema URLs. Validation continues to use the authored schema and its original reference paths.
